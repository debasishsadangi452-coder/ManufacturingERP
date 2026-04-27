from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from groq import Groq
import logging
import json
from .tools import TOOLS_DEFINITION, TOOL_MAP
from django.conf import settings
from rest_framework.permissions import IsAuthenticated

logger = logging.getLogger(__name__)

def get_erp_state_summary():
    """Helper to gather critical data points for AI analysis."""
    from inventory.models import Stock
    from procurement.models import PurchaseOrder
    from production.models import ProductionOrder
    from maintenance.models import Equipment
    
    low_stock = Stock.objects.filter(quantity__lt=100)
    pending_po = PurchaseOrder.objects.filter(status='pending').count()
    running_prod = ProductionOrder.objects.filter(status='running').count()
    unhealthy_equip = Equipment.objects.filter(health__lt=70).count()
    
    summary = {
        "low_stock_items": [s.item.name for s in low_stock[:5]],
        "pending_purchase_orders": pending_po,
        "active_production_batches": running_prod,
        "equipment_requiring_maintenance": unhealthy_equip,
    }
    return summary

class InsightsView(APIView):
    permission_classes = [IsAuthenticated]
    
    def get(self, request):
        state = get_erp_state_summary()
        
        config = getattr(settings, 'AI_CONFIG', {})
        api_key = config.get('GROQ_API_KEY')
        
        if not api_key:
            return Response({
                "insights": [
                    {"title": "AI Assistant Offline", "prediction": "Please configure your GROQ_API_KEY in the backend to enable live AI insights.", "impact": "medium", "confidence": 100}
                ],
                "raw_state": state
            }, status=status.HTTP_200_OK)

        client = Groq(api_key=api_key)
        
        prompt = f"""
        Given the following state of a Manufacturing ERP, provide 3 short, actionable AI insights or predictions.
        Focus on automation and risk mitigation.
        
        ERP STATE:
        {json.dumps(state)}
        
        FORMAT: Return a JSON list of objects with fields 'title', 'prediction', 'impact' (critical/high/medium), and 'confidence' (70-99).
        """
        
        try:
            response = client.chat.completions.create(
                model=config.get('MODEL', "llama-3.3-70b-versatile"),
                messages=[{"role": "user", "content": prompt}],
                response_format={"type": "json_object"},
            )
            
            content = response.choices[0].message.content
            insights = json.loads(content).get('insights', [])
            
            return Response({
                "insights": insights,
                "raw_state": state
            }, status=status.HTTP_200_OK)
        except Exception as e:
            logger.error(f"AI Insights Error: {e}")
            return Response({
                "insights": [
                    {"title": "AI Analysis Failed", "prediction": f"The AI engine encountered an error: {str(e)}", "impact": "medium", "confidence": 0}
                ],
                "error": str(e)
            }, status=status.HTTP_200_OK) # Return 200 with error info to keep UI happy


class ChatView(APIView):
    """
    Stateful AI chat endpoint. Accepts full conversation history so that
    multi-turn confirmation flows work correctly.
    """
    permission_classes = [IsAuthenticated]

    def post(self, request):
        user_message = request.data.get('message', '').strip()
        # history: list of {"role": "user"|"assistant", "content": str}
        history = request.data.get('history', [])

        if not user_message:
            return Response({"error": "Message is required"}, status=status.HTTP_400_BAD_REQUEST)

        config = getattr(settings, 'AI_CONFIG', {})
        api_key = config.get('GROQ_API_KEY')
        
        if not api_key:
            return Response({
                "response": "I'm currently offline because my GROQ_API_KEY is not configured in the backend. Please add your API key to the environment variables to start chatting!",
                "refresh": False,
                "actions": []
            }, status=status.HTTP_200_OK)

        client = Groq(api_key=api_key)
        model = config.get('MODEL', "llama-3.3-70b-versatile")

        system_prompt = (
            "You are Nova, the Core AI Engine for FreshFizz Beverage ERP.\n"
            "You help operators manage Inventory, Procurement, Production, Sales, Finance, Workforce and Maintenance in real time.\n\n"
            "## OPERATIONAL GUIDELINES:\n\n"
            "1. NATIVE TOOL CALLING ONLY: You MUST use the provided tool-calling interface for all actions. Never type tags like '<function=...>' or '{{tool:...}}' in your response. The Groq API will reject them.\n"
            "2. REAL DATA: Always use tools to fetch data. Never invent figures.\n"
            "3. NO PLACEHOLDERS: Never use brackets like '<...>' or '[...]' as values in tool arguments. If a value (like quantity) is missing, ASK the user for it first.\n"
            "4. CONFIRMATION: Before calling any 'create', 'update', 'delete', or 'adjust' tool, summarize what you will do and ask 'Shall I proceed?'. Only call the tool after the user confirms.\n"
            "5. NO TECHNICAL JARGON: Do not mention tool names like 'adjust_stock'. Say 'I will update the inventory levels'.\n"
            "6. LIST BEFORE ACTION: Always call 'list' tools (e.g., list_warehouses) before asking the user to choose an item or location.\n"
            "7. CONCISE & PROFESSIONAL: Use markdown headers and bullet points. Keep it brief."
        )

        messages = [{"role": "system", "content": system_prompt}]
        
        import re
        legacy_pattern = re.compile(r'<function=.*?>.*?</function>', re.DOTALL)

        # Keep only the last 6 turns of history to save tokens
        for turn in history[-6:]:
            role = turn.get('role')
            content = turn.get('content', '')
            if role in ('user', 'assistant') and content:
                # Sanitize content: remove legacy function calls from history to avoid AI confusion
                clean_content = legacy_pattern.sub('', content).strip()
                if clean_content:
                    messages.append({"role": role, "content": clean_content})

        messages.append({"role": "user", "content": user_message})

        try:
            # Track if any data-altering tool was successfully executed
            data_changed = False
            write_tools = {
                "create_item", "create_warehouse", "create_vendor", "create_customer", 
                "create_sales_order", "create_production_order", "adjust_stock", 
                "create_purchase_order", "schedule_maintenance", "create_expense_request", 
                "approve_expense_request", "update_production_status", "update_purchase_order_status",
                "delete_warehouse", "delete_item", "delete_vendor", "delete_customer",
                "record_quality_check", "create_recipe", "submit_leave_request", 
                "update_vehicle_status", "create_goods_receipt"
            }

            # Agentic loop: resolve tool calls until the AI produces a final text reply
            all_actions = []
            for _ in range(6):
                try:
                    response = client.chat.completions.create(
                        model=model,
                        messages=messages,
                        tools=TOOLS_DEFINITION,
                        tool_choice="auto",
                        max_tokens=4096,
                    )
                except Exception as e:
                    # Log the error and raise to avoid useless fallback on small TPM models
                    logger.error(f"Groq primary model error: {e}")
                    raise e

                response_message = response.choices[0].message
                tool_calls = getattr(response_message, 'tool_calls', None)

                # No tool calls → final text answer
                if not tool_calls:
                    final_text = response_message.content or "I could not generate a response. Please try again."
                    # CLEANUP: Remove any legacy function tags if they accidentally leaked
                    final_text = re.sub(r'<function=.*?>.*?</function>', '', final_text)
                    final_text = re.sub(r'<function=.*?>', '', final_text)
                    final_text = re.sub(r'{{tool:.*?}}', '', final_text)
                    
                    return Response({
                        "response": final_text.strip(),
                        "refresh": data_changed,
                        "actions": all_actions
                    }, status=status.HTTP_200_OK)

                # Append assistant's tool-calling turn and process each call
                messages.append(response_message)

                for tool_call in tool_calls:
                    function_name = tool_call.function.name
                    function_to_call = TOOL_MAP.get(function_name)

                    try:
                        function_args = json.loads(tool_call.function.arguments or '{}')
                        if not isinstance(function_args, dict):
                            function_args = {}
                    except (json.JSONDecodeError, TypeError):
                        function_args = {}

                    # --- SAFETY CHECK: Human-in-the-loop for write operations ---
                    if function_name in write_tools:
                        # Check if the user's latest message is a clear confirmation
                        confirm_keywords = ['yes', 'confirm', 'proceed', 'ok', 'do it', 'go ahead', 'correct', 'shall i proceed']
                        is_confirmed = any(word in user_message.lower() for word in confirm_keywords)
                        
                        if not is_confirmed:
                            # Instead of executing, we stop and ask the user to confirm.
                            # We check if the AI already asked. If not, we force a question.
                            # Always generate a clean, JSON-free summary for write operations
                            summary_items = []
                            for k, v in function_args.items():
                                label = k.replace('_', ' ').title()
                                value = v
                                # Special handling for warehouse name lookup
                                if k == 'warehouse_id':
                                    label = "Warehouse"
                                    try:
                                        from inventory.models import Warehouse
                                        wh = Warehouse.objects.get(id=v)
                                        value = wh.name
                                    except: pass
                                summary_items.append(f"• **{label}**: {value}")
                            
                            details = "\n".join(summary_items)
                            ai_text = f"I've prepared the details for this action. Please review them:\n\n{details}\n\nShall I proceed? (Or tell me what to change)"
                            
                            # Combine any existing actions (like warehouse buttons) with confirmation buttons
                            final_actions = all_actions + [
                                {"label": "✅ Yes, proceed", "action": "confirm_suggested_action"},
                                {"label": "✏️ Edit details", "action": "edit_action_details"}
                            ]

                            return Response({
                                "response": ai_text,
                                "refresh": False,
                                "actions": final_actions
                            }, status=status.HTTP_200_OK)
                    # ------------------------------------------------------------
                    
                    # Also detect if the AI is listing warehouses to show buttons
                    if function_name == "list_warehouses":
                        try:
                            wh_data = json.loads(function_to_call(request.user))
                            if isinstance(wh_data, list):
                                for wh in wh_data:
                                    all_actions.append({
                                        "label": f"📍 {wh['name']}",
                                        "action": "select_warehouse",
                                        "data": {"warehouseId": wh['id'], "warehouseName": wh['name']}
                                    })
                        except: pass

                    if function_to_call:
                        logger.info(f"[AI Tool] {function_name}({function_args})")
                        function_args.pop('user', None)
                        try:
                            function_response = function_to_call(request.user, **function_args)
                            # If tool returned success, mark data as changed for frontend refresh
                            if function_name in write_tools:
                                res_data = json.loads(function_response)
                                if "success" in res_data and res_data["success"]:
                                    data_changed = True
                                    
                                    # Proactively suggest next steps via buttons instead of listing tool names in text
                                    if function_name == "create_item":
                                        all_actions.append({
                                            "label": "📦 Adjust Stock", 
                                            "action": "adjust_stock_flow", 
                                            "data": {"itemId": res_data.get('item_id'), "itemName": res_data.get('name')}
                                        })
                                        all_actions.append({"label": "📊 Check Inventory Status", "action": "check_stock"})
                        except Exception as tool_err:
                            logger.error(f"[AI Tool] {function_name} crashed: {tool_err}")
                            function_response = json.dumps({
                                "error": f"Tool '{function_name}' failed: {str(tool_err)}"
                            })
                    else:
                        logger.warning(f"[AI Tool] Unknown tool: {function_name}")
                        function_response = json.dumps({"error": f"Unknown tool: {function_name}"})

                    messages.append({
                        "tool_call_id": tool_call.id,
                        "role": "tool",
                        "name": function_name,
                        "content": function_response,
                    })

            return Response({
                "response": (
                    "I ran several analysis steps but could not produce a final answer. "
                    "Please try rephrasing your question."
                )
            }, status=status.HTTP_200_OK)

        except Exception as e:
            logger.exception("Groq Integration Error")
            return Response({
                "error": "AI Assistant error",
                "details": str(e)
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
