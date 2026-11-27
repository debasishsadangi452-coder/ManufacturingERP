import json
from unittest.mock import MagicMock, patch

from django.core.cache import cache
from django.test import SimpleTestCase, override_settings
from rest_framework.test import APITestCase

from ai_assistant import budget
from ai_assistant.agents import FULL_TOOLS_DEFINITION, build_system_prompt, get_agent_tools
from ai_assistant.tests import CHAT_URL, make_company_on_plan, make_user, mock_groq_client


def names(message, history=()):
    return {t["function"]["name"] for t in budget.select_tools(FULL_TOOLS_DEFINITION, message, history)}


def size(value):
    return len(json.dumps(value))


class ToolSelectionTests(SimpleTestCase):
    def test_the_needed_tool_is_offered(self):
        cases = {
            "which sugar suppliers are cheapest for us": "recommend_suppliers",
            "please order 500 kg of sugar": "procure_item",
            "can we finish 5000 units of cola by friday": "check_order_feasibility",
            "which line is losing money": "analyze_line_profitability",
            "which machines are likely to fail soon": "predict_equipment_failure",
            "book a sales order for Acme": "create_sales_order",
            "who is absent from the staff today": "list_attendance",
            "what is our cash flow next month": "forecast_cash_flow",
            "put in a leave request for Ravi": "submit_leave_request",
            "give me a factory snapshot": "get_digital_twin",
            "remove the vendor Acme": "delete_vendor",
            "stok kitna hai": "get_inventory_summary",
        }
        for message, tool in cases.items():
            self.assertIn(tool, names(message), message)

    def test_follow_ups_use_the_earlier_turns(self):
        history = [{"role": "user", "content": "create a production order for 100 Cola"},
                   {"role": "assistant", "content": "Which line? 1. Line A 2. Line B"}]
        for reply in ("yes", "2", "the second one please"):
            self.assertIn("create_production_order", names(reply, history), reply)

    def test_far_fewer_tokens_than_sending_everything(self):
        for message in ("what is our cash flow", "show machine health", "hello there friend",
                        "which customers owe us on invoices", "order 500 kg sugar"):
            chosen = budget.select_tools(FULL_TOOLS_DEFINITION, message)
            self.assertLess(size(chosen), size(FULL_TOOLS_DEFINITION) * 0.4, message)
            self.assertFalse([t for t in chosen if t["function"]["name"].startswith("delete_")])

    def test_a_specialist_never_gets_tools_outside_its_list(self):
        user = MagicMock(role="sales")
        definition, _ = get_agent_tools("sales", user)
        allowed = {t["function"]["name"] for t in definition}
        chosen = {t["function"]["name"] for t in budget.select_tools(definition, "machine breakdown repair")}
        self.assertTrue(chosen <= allowed)
        self.assertTrue(chosen)

    def test_the_system_prompt_is_short(self):
        self.assertLess(len(build_system_prompt("plant-manager", MagicMock(role="admin"))), 1500)


class CompactionTests(SimpleTestCase):
    def test_long_lists_keep_the_relevant_rows(self):
        rows = [{"id": i, "name": f"Item {i}", "note": None} for i in range(200)]
        rows[150]["name"] = "Amber Bottle"
        out = budget.compact_result(json.dumps(rows), "adjust stock of amber bottles")
        self.assertIn("Amber Bottle", out)
        self.assertIn('"total":200', out)
        self.assertLess(len(out), len(json.dumps(rows)) / 5)

    def test_short_results_are_unchanged_in_meaning(self):
        data = {"success": True, "new_quantity": 5}
        self.assertEqual(json.loads(budget.compact_result(json.dumps(data))), data)

    def test_history_is_capped_and_keeps_the_question(self):
        history = [{"role": "assistant", "content": "x" * 5000 + " Shall I proceed?"}] * 6
        trimmed = budget.trim_history(history)
        self.assertEqual(len(trimmed), budget.HISTORY_TURNS)
        self.assertTrue(trimmed[-1]["content"].endswith("Shall I proceed?"))
        self.assertLess(len(trimmed[-1]["content"]), 700)

    def test_reasoning_options(self):
        self.assertEqual(budget.reasoning_options("gemini-flash-latest", True, "low"), {"reasoning_effort": "low"})
        self.assertEqual(budget.reasoning_options("openai/gpt-oss-20b", False, "low"),
                         {"extra_body": {"reasoning_effort": "low"}})
        self.assertEqual(budget.reasoning_options("llama-3.1-8b-instant", False, "low"), {})
        self.assertEqual(budget.reasoning_options("openai/gpt-oss-20b", False, ""), {})


@override_settings(AI_CONFIG={"GROQ_API_KEY": "test", "MODEL": "openai/gpt-oss-20b"})
class ChatBudgetTests(APITestCase):
    def setUp(self):
        cache.clear()
        company = make_company_on_plan("Budget Co", "premium_ai")
        self.client.force_authenticate(make_user(company, "admin@budget"))

    @patch("ai_assistant.views.Groq")
    def test_the_model_receives_a_trimmed_request(self, groq):
        client = mock_groq_client(groq)
        res = self.client.post(CHAT_URL, {
            "message": "write an email to our supplier about the delay",
            "history": [{"role": "user", "content": "y" * 5000}],
        }, format="json")
        self.assertEqual(res.status_code, 200)
        sent = client.chat.completions.create.call_args.kwargs
        self.assertLess(len(sent["tools"]), 20)
        self.assertEqual(sent["extra_body"], {"reasoning_effort": "low"})
        self.assertTrue(all(len(m["content"]) < 1600 for m in sent["messages"]))
