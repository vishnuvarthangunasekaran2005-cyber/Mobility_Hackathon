import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Bot, Send, User, Sparkles, AlertTriangle, ShieldCheck,
  RefreshCw, CornerDownLeft
} from 'lucide-react';
import { api } from '../services/api';
import { ChatResponse } from '../types';

export const AICopilot: React.FC = () => {
  const [searchParams] = useSearchParams();
  const vehicleIdParam = searchParams.get('vehicle_id');

  const [messages, setMessages] = useState<Array<{ role: 'user' | 'assistant'; content: string; provider?: string }>>([
    {
      role: 'assistant',
      content: "Hello! I am AutoSage AI Copilot. I analyze real-time fleet telemetry, active anomalies, RepairProof outcomes, and Maintenance Debt records directly from your database. How can I assist you with the fleet today?",
      provider: "System Connected"
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [suggestedQuestions, setSuggestedQuestions] = useState<string[]>([
    "Which vehicle is most likely to need attention?",
    "Why is Vehicle V-014 flagged?",
    "What is our fleet maintenance debt ranking?",
    "Which repairs have not been verified?"
  ]);

  const handleSend = async (messageText: string) => {
    if (!messageText.trim() || loading) return;

    const userMsg = messageText.trim();
    setInput('');
    setMessages((prev) => [...prev, { role: 'user', content: userMsg }]);
    setLoading(true);

    try {
      const res = await api.chatCopilot(userMsg, vehicleIdParam ? Number(vehicleIdParam) : undefined);
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: res.reply, provider: res.provider }
      ]);
      if (res.suggested_questions && res.suggested_questions.length > 0) {
        setSuggestedQuestions(res.suggested_questions);
      }
    } catch (err) {
      console.error(err);
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: "Sorry, I encountered an issue retrieving real fleet records from the database. Please check your backend connection.",
          provider: "Local System Error"
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-extrabold text-white tracking-tight flex items-center gap-2">
            <span>AI Fleet Maintenance Copilot</span>
            <span className="text-xs font-semibold px-2 py-0.5 rounded bg-cyanPrimary/10 border border-cyanPrimary/30 text-cyanPrimary flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" />
              Grounded in Real Telemetry
            </span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Fleet intelligence assistant backed by live SQLite fleet records with deterministic fallback.
          </p>
        </div>
      </div>

      {/* Chat Window */}
      <div className="bg-surface border border-borderMuted rounded-2xl flex flex-col h-[65vh] shadow-xl overflow-hidden">
        {/* Messages Stream */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`flex gap-3 ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {m.role === 'assistant' && (
                <div className="w-8 h-8 rounded-lg bg-cyanPrimary/15 border border-cyanPrimary/30 text-cyanPrimary flex items-center justify-center shrink-0 mt-0.5">
                  <Bot className="w-4 h-4" />
                </div>
              )}

              <div className={`max-w-[80%] rounded-xl p-4 text-xs leading-relaxed space-y-1.5 ${
                m.role === 'user'
                  ? 'bg-cyanPrimary text-slate-950 font-medium'
                  : 'bg-surfaceLight/70 border border-borderMuted text-slate-200'
              }`}>
                <div className="whitespace-pre-wrap">{m.content}</div>
                {m.provider && (
                  <div className={`text-[10px] font-mono pt-1 border-t ${m.role === 'user' ? 'border-cyan-700 text-cyan-950' : 'border-borderMuted text-slate-400'}`}>
                    Source: {m.provider}
                  </div>
                )}
              </div>

              {m.role === 'user' && (
                <div className="w-8 h-8 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 flex items-center justify-center shrink-0 mt-0.5">
                  <User className="w-4 h-4" />
                </div>
              )}
            </div>
          ))}

          {loading && (
            <div className="flex gap-3 items-center text-xs text-slate-400">
              <div className="w-8 h-8 rounded-lg bg-cyanPrimary/10 border border-cyanPrimary/20 text-cyanPrimary flex items-center justify-center shrink-0">
                <RefreshCw className="w-4 h-4 animate-spin" />
              </div>
              <span className="italic">Querying fleet telemetry database and evaluating constraints...</span>
            </div>
          )}
        </div>

        {/* Suggested Quick Questions */}
        <div className="px-6 py-2.5 bg-background/50 border-t border-borderMuted flex items-center gap-2 overflow-x-auto text-xs">
          <span className="text-[10px] uppercase font-bold text-slate-400 shrink-0">Suggestions:</span>
          {suggestedQuestions.map((q, idx) => (
            <button
              key={idx}
              onClick={() => handleSend(q)}
              className="px-2.5 py-1 rounded-full bg-surface border border-borderMuted hover:border-cyanPrimary/40 text-[11px] text-slate-300 hover:text-white shrink-0 cursor-pointer transition-all"
            >
              {q}
            </button>
          ))}
        </div>

        {/* Input Bar */}
        <div className="p-4 bg-surface border-t border-borderMuted">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend(input);
            }}
            className="flex items-center gap-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask anything about vehicles, failure risks, maintenance debt, or unverified repairs..."
              className="flex-1 bg-background border border-borderMuted text-xs rounded-xl px-4 py-3 text-slate-100 placeholder-slate-400 focus:outline-none focus:border-cyanPrimary focus:ring-1 focus:ring-cyanPrimary"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="px-4 py-3 rounded-xl bg-cyanPrimary text-slate-950 font-bold text-xs hover:bg-cyanHover disabled:opacity-40 transition-all cursor-pointer flex items-center gap-1.5"
            >
              <span>Send</span>
              <CornerDownLeft className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
