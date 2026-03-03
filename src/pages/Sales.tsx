import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users,
  Mail,
  Phone,
  Building2,
  TrendingUp,
  DollarSign,
  Target,
  Calendar,
  Search,
  Filter,
  Plus,
  MoreVertical,
  Send,
  Link2,
  RefreshCw,
  CheckCircle,
  Clock,
  AlertCircle,
  Star,
  UserPlus,
  MailPlus,
  Download,
  Upload,
  Settings,
  X,
  ChevronDown,
  ExternalLink,
} from 'lucide-react';
import { MainLayout } from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { useAI } from '@/contexts/AIContext';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend
} from 'recharts';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';

interface Lead {
  id: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  status: 'new' | 'contacted' | 'qualified' | 'proposal' | 'negotiation' | 'won' | 'lost';
  value: number;
  source: string;
  assignedTo: string;
  lastContact: Date;
  nextFollowUp: Date;
  score: number;
  notes: string;
}

interface SalesRep {
  id: string;
  name: string;
  email: string;
  avatar: string;
  deals: number;
  revenue: number;
}

const mockLeads: Lead[] = [
  { id: '1', name: 'John Smith', email: 'john@acmecorp.com', phone: '+1 555-0101', company: 'Acme Corp', status: 'qualified', value: 45000, source: 'Website', assignedTo: 'Sarah Wilson', lastContact: new Date('2024-01-10'), nextFollowUp: new Date('2024-01-15'), score: 85, notes: 'Very interested in bulk orders' },
  { id: '2', name: 'Emily Johnson', email: 'emily@techstart.io', phone: '+1 555-0102', company: 'TechStart', status: 'proposal', value: 32000, source: 'LinkedIn', assignedTo: 'Mike Chen', lastContact: new Date('2024-01-12'), nextFollowUp: new Date('2024-01-14'), score: 72, notes: 'Reviewing proposal' },
  { id: '3', name: 'Robert Davis', email: 'robert@megamart.com', phone: '+1 555-0103', company: 'MegaMart', status: 'negotiation', value: 78000, source: 'Referral', assignedTo: 'Sarah Wilson', lastContact: new Date('2024-01-11'), nextFollowUp: new Date('2024-01-13'), score: 92, notes: 'Final pricing discussion' },
  { id: '4', name: 'Lisa Brown', email: 'lisa@freshfoods.co', phone: '+1 555-0104', company: 'Fresh Foods', status: 'new', value: 15000, source: 'Trade Show', assignedTo: '', lastContact: new Date('2024-01-13'), nextFollowUp: new Date('2024-01-16'), score: 45, notes: 'Needs initial contact' },
  { id: '5', name: 'Michael Wilson', email: 'michael@globaldrinks.com', phone: '+1 555-0105', company: 'Global Drinks', status: 'contacted', value: 120000, source: 'HubSpot', assignedTo: 'James Lee', lastContact: new Date('2024-01-09'), nextFollowUp: new Date('2024-01-15'), score: 68, notes: 'Large distribution opportunity' },
  { id: '6', name: 'Jennifer Taylor', email: 'jennifer@healthybev.com', phone: '+1 555-0106', company: 'HealthyBev', status: 'won', value: 55000, source: 'Website', assignedTo: 'Sarah Wilson', lastContact: new Date('2024-01-08'), nextFollowUp: new Date('2024-02-01'), score: 100, notes: 'Contract signed!' },
  { id: '7', name: 'David Anderson', email: 'david@quickstop.net', phone: '+1 555-0107', company: 'QuickStop', status: 'lost', value: 28000, source: 'Cold Call', assignedTo: 'Mike Chen', lastContact: new Date('2024-01-05'), nextFollowUp: new Date('2024-03-01'), score: 20, notes: 'Went with competitor' },
];

const salesReps: SalesRep[] = [
  { id: '1', name: 'Sarah Wilson', email: 'sarah@company.com', avatar: 'SW', deals: 12, revenue: 245000 },
  { id: '2', name: 'Mike Chen', email: 'mike@company.com', avatar: 'MC', deals: 8, revenue: 178000 },
  { id: '3', name: 'James Lee', email: 'james@company.com', avatar: 'JL', deals: 15, revenue: 312000 },
  { id: '4', name: 'Emma Garcia', email: 'emma@company.com', avatar: 'EG', deals: 10, revenue: 198000 },
];

const statusConfig = {
  new: { label: 'New', color: 'bg-info/20 text-info border-info/30', icon: Star },
  contacted: { label: 'Contacted', color: 'bg-secondary text-foreground border-border', icon: Phone },
  qualified: { label: 'Qualified', color: 'bg-primary/20 text-primary border-primary/30', icon: CheckCircle },
  proposal: { label: 'Proposal', color: 'bg-warning/20 text-warning border-warning/30', icon: Mail },
  negotiation: { label: 'Negotiation', color: 'bg-purple-500/20 text-purple-400 border-purple-500/30', icon: TrendingUp },
  won: { label: 'Won', color: 'bg-success/20 text-success border-success/30', icon: CheckCircle },
  lost: { label: 'Lost', color: 'bg-destructive/20 text-destructive border-destructive/30', icon: AlertCircle },
};

const Sales = () => {
  const [leads, setLeads] = useState<Lead[]>(mockLeads);
  const [selectedLeads, setSelectedLeads] = useState<string[]>([]);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showBulkEmail, setShowBulkEmail] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [showAddLead, setShowAddLead] = useState(false);
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const [hubspotSyncing, setHubspotSyncing] = useState(false);
  const { predictDemand } = useAI();
  const [activeView, setActiveView] = useState<'leads' | 'forecast'>('leads');

  const demandData = predictDemand('month');
  const chartData = [
    { name: 'Week 1', historical: 450, predicted: 450 },
    { name: 'Week 2', historical: 520, predicted: 520 },
    { name: 'Week 3', historical: 480, predicted: 480 },
    { name: 'Week 4', historical: 610, predicted: 610 },
    { name: 'Week 5', historical: 590, predicted: 750 },
    { name: 'Week 6', historical: null, predicted: 820 },
    { name: 'Week 7', historical: null, predicted: 790 },
    { name: 'Week 8', historical: null, predicted: 850 },
  ];

  const chartConfig = {
    historical: {
      label: "Historical Demand",
      color: "hsl(var(--primary))",
    },
    predicted: {
      label: "AI Prediction",
      color: "hsl(var(--info))",
    },
  };

  const filteredLeads = leads.filter(lead => {
    const matchesStatus = filterStatus === 'all' || lead.status === filterStatus;
    const matchesSearch = lead.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      lead.company.toLowerCase().includes(searchQuery.toLowerCase()) ||
      lead.email.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  const toggleLeadSelection = (id: string) => {
    setSelectedLeads(prev =>
      prev.includes(id) ? prev.filter(l => l !== id) : [...prev, id]
    );
  };

  const selectAllLeads = () => {
    if (selectedLeads.length === filteredLeads.length) {
      setSelectedLeads([]);
    } else {
      setSelectedLeads(filteredLeads.map(l => l.id));
    }
  };

  const handleBulkEmail = () => {
    if (selectedLeads.length === 0) {
      toast.error('Please select leads first');
      return;
    }
    setShowBulkEmail(true);
  };

  const sendBulkEmail = () => {
    if (!emailSubject || !emailBody) {
      toast.error('Please fill in subject and body');
      return;
    }
    toast.success(`Sending emails to ${selectedLeads.length} leads...`);
    setTimeout(() => {
      toast.success('All emails sent successfully!');
      setShowBulkEmail(false);
      setEmailSubject('');
      setEmailBody('');
      setSelectedLeads([]);
    }, 2000);
  };

  const assignLeads = (repId: string) => {
    const rep = salesReps.find(r => r.id === repId);
    if (!rep) return;

    setLeads(prev => prev.map(lead =>
      selectedLeads.includes(lead.id) ? { ...lead, assignedTo: rep.name } : lead
    ));
    toast.success(`Assigned ${selectedLeads.length} leads to ${rep.name}`);
    setShowAssignModal(false);
    setSelectedLeads([]);
  };

  const syncHubSpot = () => {
    setHubspotSyncing(true);
    toast.info('Syncing with HubSpot...');
    setTimeout(() => {
      setHubspotSyncing(false);
      toast.success('HubSpot sync complete! 12 new leads imported.');
    }, 3000);
  };

  const totalValue = leads.reduce((sum, l) => sum + l.value, 0);
  const wonValue = leads.filter(l => l.status === 'won').reduce((sum, l) => sum + l.value, 0);
  const pipelineValue = leads.filter(l => !['won', 'lost'].includes(l.status)).reduce((sum, l) => sum + l.value, 0);

  return (
    <MainLayout title="Sales & CRM" subtitle="Manage leads, track deals, and grow revenue">
      <div className="space-y-6">
        {/* Tabs */}
        <div className="flex bg-secondary/30 p-1 rounded-lg w-fit">
          <button
            onClick={() => setActiveView('leads')}
            className={cn(
              "px-4 py-2 rounded-md text-sm font-medium transition-all",
              activeView === 'leads' ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
            )}
          >
            Leads Management
          </button>
          <button
            onClick={() => setActiveView('forecast')}
            className={cn(
              "px-4 py-2 rounded-md text-sm font-medium transition-all",
              activeView === 'forecast' ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
            )}
          >
            Demand Forecasting
          </button>
        </div>

        {activeView === 'leads' ? (
          <>
            {/* Metrics */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0 }}>
                <Card className="glass-card">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-muted-foreground">Total Leads</p>
                        <p className="text-2xl font-bold text-foreground">{leads.length}</p>
                      </div>
                      <div className="h-12 w-12 rounded-xl bg-primary/20 flex items-center justify-center">
                        <Users className="h-6 w-6 text-primary" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
                <Card className="glass-card">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-muted-foreground">Pipeline Value</p>
                        <p className="text-2xl font-bold text-foreground">${(pipelineValue / 1000).toFixed(0)}K</p>
                      </div>
                      <div className="h-12 w-12 rounded-xl bg-info/20 flex items-center justify-center">
                        <Target className="h-6 w-6 text-info" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
                <Card className="glass-card">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-muted-foreground">Won Revenue</p>
                        <p className="text-2xl font-bold text-success">${(wonValue / 1000).toFixed(0)}K</p>
                      </div>
                      <div className="h-12 w-12 rounded-xl bg-success/20 flex items-center justify-center">
                        <DollarSign className="h-6 w-6 text-success" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
                <Card className="glass-card">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm text-muted-foreground">Win Rate</p>
                        <p className="text-2xl font-bold text-foreground">
                          {((leads.filter(l => l.status === 'won').length / leads.filter(l => ['won', 'lost'].includes(l.status)).length) * 100 || 0).toFixed(0)}%
                        </p>
                      </div>
                      <div className="h-12 w-12 rounded-xl bg-warning/20 flex items-center justify-center">
                        <TrendingUp className="h-6 w-6 text-warning" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            </div>

            {/* Actions Bar */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
              <Card className="glass-card">
                <CardContent className="p-4">
                  <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
                      <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <input
                          type="text"
                          placeholder="Search leads..."
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          className="pl-9 pr-4 py-2 bg-secondary/50 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 w-full"
                        />
                      </div>
                      <select
                        value={filterStatus}
                        onChange={(e) => setFilterStatus(e.target.value)}
                        className="px-3 py-2 bg-secondary/50 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 w-full sm:w-48"
                      >
                        <option value="all">All Status</option>
                        <option value="new">New</option>
                        <option value="contacted">Contacted</option>
                        <option value="qualified">Qualified</option>
                        <option value="proposal">Proposal</option>
                        <option value="negotiation">Negotiation</option>
                        <option value="won">Won</option>
                        <option value="lost">Lost</option>
                      </select>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Button variant="outline" size="sm" className="flex-1 sm:flex-none" onClick={syncHubSpot} disabled={hubspotSyncing}>
                        <RefreshCw className={cn("h-4 w-4 mr-2", hubspotSyncing && "animate-spin")} />
                        Sync HubSpot
                      </Button>
                      <Button variant="outline" size="sm" className="flex-1 sm:flex-none" onClick={handleBulkEmail}>
                        <MailPlus className="h-4 w-4 mr-2" />
                        Bulk Email ({selectedLeads.length})
                      </Button>
                      <Button variant="outline" size="sm" className="flex-1 sm:flex-none" onClick={() => setShowAssignModal(true)} disabled={selectedLeads.length === 0}>
                        <UserPlus className="h-4 w-4 mr-2" />
                        Assign
                      </Button>
                      <Button size="sm" className="w-full sm:w-auto" onClick={() => setShowAddLead(true)}>
                        <Plus className="h-4 w-4 mr-2" />
                        Add Lead
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Leads Table */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
              <Card className="glass-card">
                <CardHeader className="pb-0">
                  <div className="flex items-center justify-between">
                    <CardTitle>Leads ({filteredLeads.length})</CardTitle>
                    <Button variant="ghost" size="sm" onClick={selectAllLeads}>
                      {selectedLeads.length === filteredLeads.length ? 'Deselect All' : 'Select All'}
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th className="w-12"></th>
                          <th>Contact</th>
                          <th>Company</th>
                          <th>Status</th>
                          <th>Value</th>
                          <th>Score</th>
                          <th>Assigned To</th>
                          <th>Next Follow-up</th>
                          <th className="w-12"></th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredLeads.map((lead) => {
                          const StatusIcon = statusConfig[lead.status].icon;
                          return (
                            <tr key={lead.id} className={cn(selectedLeads.includes(lead.id) && "bg-primary/5")}>
                              <td>
                                <input
                                  type="checkbox"
                                  checked={selectedLeads.includes(lead.id)}
                                  onChange={() => toggleLeadSelection(lead.id)}
                                  className="rounded border-border"
                                />
                              </td>
                              <td>
                                <div>
                                  <p className="font-medium text-foreground">{lead.name}</p>
                                  <p className="text-xs text-muted-foreground">{lead.email}</p>
                                </div>
                              </td>
                              <td>
                                <div className="flex items-center gap-2">
                                  <Building2 className="h-4 w-4 text-muted-foreground" />
                                  <span>{lead.company}</span>
                                </div>
                              </td>
                              <td>
                                <Badge className={cn("border", statusConfig[lead.status].color)}>
                                  <StatusIcon className="h-3 w-3 mr-1" />
                                  {statusConfig[lead.status].label}
                                </Badge>
                              </td>
                              <td className="font-medium">${lead.value.toLocaleString()}</td>
                              <td>
                                <div className="flex items-center gap-2">
                                  <div className="w-16 h-2 bg-secondary rounded-full overflow-hidden">
                                    <div
                                      className={cn(
                                        "h-full rounded-full",
                                        lead.score >= 80 ? "bg-success" : lead.score >= 50 ? "bg-warning" : "bg-destructive"
                                      )}
                                      style={{ width: `${lead.score}%` }}
                                    />
                                  </div>
                                  <span className="text-sm">{lead.score}</span>
                                </div>
                              </td>
                              <td>
                                {lead.assignedTo ? (
                                  <Badge variant="outline">{lead.assignedTo}</Badge>
                                ) : (
                                  <span className="text-muted-foreground text-sm">Unassigned</span>
                                )}
                              </td>
                              <td className="text-sm">
                                {lead.nextFollowUp.toLocaleDateString()}
                              </td>
                              <td>
                                <Button variant="ghost" size="icon" className="h-8 w-8">
                                  <MoreVertical className="h-4 w-4" />
                                </Button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Sales Team Performance */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}>
              <Card className="glass-card">
                <CardHeader>
                  <CardTitle>Sales Team Performance</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
                    {salesReps.map((rep) => (
                      <div key={rep.id} className="p-4 bg-secondary/30 rounded-xl">
                        <div className="flex items-center gap-3 mb-3">
                          <div className="h-10 w-10 rounded-full bg-primary/20 flex items-center justify-center text-primary font-semibold">
                            {rep.avatar}
                          </div>
                          <div>
                            <p className="font-medium text-foreground">{rep.name}</p>
                            <p className="text-xs text-muted-foreground">{rep.email}</p>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-sm">
                          <div>
                            <p className="text-muted-foreground">Deals</p>
                            <p className="font-semibold text-foreground">{rep.deals}</p>
                          </div>
                          <div>
                            <p className="text-muted-foreground">Revenue</p>
                            <p className="font-semibold text-success">${(rep.revenue / 1000).toFixed(0)}K</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </>
        ) : (
          <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} className="space-y-6">
            <Card className="glass-card">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>AI Demand Forecasting</CardTitle>
                    <p className="text-sm text-muted-foreground">Predicting customer demand based on seasonal trends and historical data</p>
                  </div>
                  <Badge variant="outline" className="bg-info/10 text-info border-info/20">
                    <TrendingUp className="h-3 w-3 mr-1" /> AI Powered
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="h-[400px] w-full pt-4">
                  <ChartContainer config={chartConfig} className="h-full w-full">
                    <AreaChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="colorHist" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="var(--color-historical)" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="var(--color-historical)" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="colorPred" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="var(--color-predicted)" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="var(--color-predicted)" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                      <XAxis
                        dataKey="name"
                        stroke="hsl(var(--muted-foreground))"
                        fontSize={12}
                        tickLine={false}
                        axisLine={false}
                      />
                      <YAxis
                        stroke="hsl(var(--muted-foreground))"
                        fontSize={12}
                        tickLine={false}
                        axisLine={false}
                        tickFormatter={(value) => `${value}`}
                      />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Area
                        type="monotone"
                        dataKey="historical"
                        stroke="var(--color-historical)"
                        fillOpacity={1}
                        fill="url(#colorHist)"
                        strokeWidth={2}
                      />
                      <Area
                        type="monotone"
                        dataKey="predicted"
                        stroke="var(--color-predicted)"
                        fillOpacity={1}
                        fill="url(#colorPred)"
                        strokeWidth={2}
                        strokeDasharray="5 5"
                      />
                      <Legend />
                    </AreaChart>
                  </ChartContainer>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
                  <div className="p-4 rounded-xl bg-primary/5 border border-primary/10">
                    <p className="text-xs font-semibold text-primary uppercase tracking-wider mb-1">Predicted Peak</p>
                    <p className="text-2xl font-bold">Week 6</p>
                    <p className="text-sm text-primary/70 mt-1">Expected 35% increase in orders</p>
                  </div>
                  <div className="p-4 rounded-xl bg-info/5 border border-info/10">
                    <p className="text-xs font-semibold text-info uppercase tracking-wider mb-1">Confidence Score</p>
                    <p className="text-2xl font-bold">94%</p>
                    <p className="text-sm text-info/70 mt-1">High reliability based on YOY data</p>
                  </div>
                  <div className="p-4 rounded-xl bg-warning/5 border border-warning/10">
                    <p className="text-xs font-semibold text-warning uppercase tracking-wider mb-1">Recommendation</p>
                    <p className="text-2xl font-bold">Stock Up</p>
                    <p className="text-sm text-warning/70 mt-1">Increase raw materials by 20%</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className="glass-card">
                <CardHeader>
                  <CardTitle>Top Predicted Products</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {[
                      { name: "Instant Ramen (Chicken)", increase: "+45%", trend: "up" },
                      { name: "Yakisoba Noodles 1kg", increase: "+12%", trend: "up" },
                      { name: "Buckwheat Soba", increase: "-5%", trend: "down" },
                      { name: "Ramen (Spicy Seafood)", increase: "+28%", trend: "up" },
                    ].map((product, i) => (
                      <div key={i} className="flex items-center justify-between p-3 bg-secondary/20 rounded-lg">
                        <span className="font-medium">{product.name}</span>
                        <div className="flex items-center gap-2">
                          <span className={cn("text-sm font-bold", product.trend === 'up' ? "text-success" : "text-destructive")}>
                            {product.increase}
                          </span>
                          <TrendingUp className={cn("h-4 w-4", product.trend === 'down' && "rotate-180")} />
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card className="glass-card">
                <CardHeader>
                  <CardTitle>Insights Summary</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-3">
                    <li className="flex gap-2 text-sm">
                      <div className="h-5 w-5 rounded-full bg-info/20 flex items-center justify-center shrink-0">
                        <div className="h-2 w-2 rounded-full bg-info" />
                      </div>
                      <span>Seasonal demand for Instant Ramen is expected to peak early this year due to current weather trends.</span>
                    </li>
                    <li className="flex gap-2 text-sm">
                      <div className="h-5 w-5 rounded-full bg-warning/20 flex items-center justify-center shrink-0">
                        <div className="h-2 w-2 rounded-full bg-warning" />
                      </div>
                      <span>Possible supply chain delay predicted for Wheat Flour suppliers in Week 5. Recommend early procurement.</span>
                    </li>
                    <li className="flex gap-2 text-sm">
                      <div className="h-5 w-5 rounded-full bg-success/20 flex items-center justify-center shrink-0">
                        <div className="h-2 w-2 rounded-full bg-success" />
                      </div>
                      <span>Promotional campaign ROI predicted at 4.2x for the upcoming holiday weekend.</span>
                    </li>
                  </ul>
                  <Button className="w-full mt-6" variant="outline">Generate Detailed AI Report</Button>
                </CardContent>
              </Card>
            </div>
          </motion.div>
        )}
      </div>

      {/* Bulk Email Modal */}
      <AnimatePresence>
        {showBulkEmail && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setShowBulkEmail(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-card border border-border rounded-2xl p-6 w-full max-w-lg"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold">Send Bulk Email</h3>
                <Button variant="ghost" size="icon" onClick={() => setShowBulkEmail(false)}>
                  <X className="h-4 w-4" />
                </Button>
              </div>
              <p className="text-sm text-muted-foreground mb-4">
                Sending to {selectedLeads.length} selected leads
              </p>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium mb-1 block">Subject</label>
                  <input
                    type="text"
                    value={emailSubject}
                    onChange={(e) => setEmailSubject(e.target.value)}
                    placeholder="Email subject..."
                    className="w-full px-3 py-2 bg-secondary/50 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium mb-1 block">Message</label>
                  <textarea
                    value={emailBody}
                    onChange={(e) => setEmailBody(e.target.value)}
                    placeholder="Email body... Use {{name}} for personalization"
                    rows={6}
                    className="w-full px-3 py-2 bg-secondary/50 border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setShowBulkEmail(false)}>Cancel</Button>
                  <Button onClick={sendBulkEmail}>
                    <Send className="h-4 w-4 mr-2" />
                    Send Emails
                  </Button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Assign Modal */}
      <AnimatePresence>
        {showAssignModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setShowAssignModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-card border border-border rounded-2xl p-6 w-full max-w-md"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold">Assign Leads</h3>
                <Button variant="ghost" size="icon" onClick={() => setShowAssignModal(false)}>
                  <X className="h-4 w-4" />
                </Button>
              </div>
              <p className="text-sm text-muted-foreground mb-4">
                Assign {selectedLeads.length} leads to a sales rep
              </p>
              <div className="space-y-2">
                {salesReps.map((rep) => (
                  <button
                    key={rep.id}
                    onClick={() => assignLeads(rep.id)}
                    className="w-full p-3 bg-secondary/30 hover:bg-secondary/50 rounded-lg flex items-center gap-3 transition-colors"
                  >
                    <div className="h-10 w-10 rounded-full bg-primary/20 flex items-center justify-center text-primary font-semibold">
                      {rep.avatar}
                    </div>
                    <div className="text-left">
                      <p className="font-medium text-foreground">{rep.name}</p>
                      <p className="text-xs text-muted-foreground">{rep.deals} active deals</p>
                    </div>
                  </button>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </MainLayout>
  );
};

export default Sales;
