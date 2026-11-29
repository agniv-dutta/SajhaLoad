import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api/client';
import { AssistantMessageResponse } from '../../types';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Banner } from '../../components/ui/Banner';
import { useToast } from '../../components/feedback/ToastContext';
import { Bot, Send, Sparkles, AlertCircle, CheckCircle, HelpCircle } from 'lucide-react';

interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  details?: AssistantMessageResponse;
}

export const AssistantPage: React.FC = () => {
  const { showToast } = useToast();
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-msg',
      sender: 'assistant',
      text: 'Namaste! I am the SajhaLoad Field Assistant. You can describe farm loads in natural language, ask why shipments were left unassigned, or ask for an explanation of trip economics and return loads.',
    },
  ]);

  const { data: assistantStatus } = useQuery({
    queryKey: ['assistantStatus'],
    queryFn: () => api.getAssistantStatus(),
    retry: 1,
  });

  const suggestedPrompts = [
    'I have 400 kg of onions ready tomorrow morning in Niphad.',
    'Why was this shipment left unassigned?',
    'Explain how this trip cost is divided between farmers.',
    'Find possible return loads for this vehicle.',
  ];

  const handleSend = async (msgToSend?: string) => {
    const text = (msgToSend || inputMessage).trim();
    if (!text || isLoading) return;

    const userMsg: ChatMessage = {
      id: `usr-${Date.now()}`,
      sender: 'user',
      text,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInputMessage('');
    setIsLoading(true);

    try {
      const response = await api.sendAssistantMessage({ message: text, allow_side_effects: true });
      const assistantMsg: ChatMessage = {
        id: `asst-${Date.now()}`,
        sender: 'assistant',
        text: response.reply,
        details: response,
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err: any) {
      showToast({
        type: 'error',
        title: 'Assistant Error',
        message: err.message || 'Unable to communicate with assistant service.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '920px' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
        <div>
          <div className="crate-tag" style={{ marginBottom: '4px' }}>
            OPERATIONAL ASSISTANT
          </div>
          <h1 style={{ fontSize: '1.65rem' }}>Sajha Field Assistant</h1>
          <p style={{ margin: '2px 0 0', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            Natural language assistance for load registration, route explanations, and backhaul discovery.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Badge variant={assistantStatus?.configured ? 'success' : 'warning'}>
            Provider: {assistantStatus?.provider || 'mock'} {assistantStatus?.configured ? '(configured)' : '(offline/mock)'}
          </Badge>
        </div>
      </div>

      <Banner variant="info" title="Deterministic Guardrails Active">
        The assistant aids with drafting and explanations. Operational bookings, trip approvals, and routing constraints
        are strictly enforced by the backend solver engine.
      </Banner>

      {/* Suggested Prompts Pills */}
      <div>
        <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '6px' }}>
          FREQUENT FIELD QUESTIONS:
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          {suggestedPrompts.map((p, i) => (
            <button
              key={i}
              onClick={() => handleSend(p)}
              style={{
                backgroundColor: '#FAF5EA',
                border: '1px solid var(--border-line)',
                borderRadius: 'var(--radius-pill)',
                padding: '4px 12px',
                fontSize: '0.8rem',
                color: 'var(--color-jamun-ink)',
                cursor: 'pointer',
                textAlign: 'left',
                transition: 'all 0.15s ease',
              }}
            >
              &ldquo;{p}&rdquo;
            </button>
          ))}
        </div>
      </div>

      {/* Chat Messages Log */}
      <Card>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', minHeight: '340px', maxHeight: '500px', overflowY: 'auto', padding: '4px' }}>
          {messages.map((m) => {
            const isUser = m.sender === 'user';
            return (
              <div
                key={m.id}
                style={{
                  display: 'flex',
                  justifyContent: isUser ? 'flex-end' : 'flex-start',
                }}
              >
                <div
                  style={{
                    maxWidth: '82%',
                    backgroundColor: isUser ? 'var(--color-jamun-ink)' : '#FAF5EA',
                    color: isUser ? '#FFFFFF' : 'var(--text-primary)',
                    border: `1px solid ${isUser ? 'transparent' : 'var(--border-line)'}`,
                    borderRadius: 'var(--radius-sm)',
                    padding: '12px 16px',
                    fontSize: '0.88rem',
                    lineHeight: 1.5,
                  }}
                >
                  <div>{m.text}</div>

                  {/* Structured extraction details if returned */}
                  {m.details?.extracted_fields && Object.keys(m.details.extracted_fields).length > 0 && (
                    <div
                      style={{
                        marginTop: '10px',
                        padding: '8px 10px',
                        backgroundColor: '#FFFFFF',
                        border: '1px solid var(--border-line)',
                        borderRadius: 'var(--radius-xs)',
                        fontSize: '0.78rem',
                      }}
                    >
                      <strong style={{ color: 'var(--color-leaf)' }}>Extracted Draft Parameters:</strong>
                      {Object.entries(m.details.extracted_fields).map(([k, v]) => (
                        <div key={k} style={{ marginTop: '2px' }}>
                          <span style={{ color: 'var(--text-muted)' }}>{k}: </span>
                          <strong>{String(v)}</strong>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Missing fields / clarification */}
                  {m.details?.needs_clarification && (
                    <div style={{ marginTop: '8px', fontSize: '0.78rem', color: 'var(--color-brinjal)' }}>
                      <strong>Needs clarification:</strong>
                      {(m.details.missing_fields || []).map((q, i) => (
                        <div key={i}>• {q}</div>
                      ))}
                    </div>
                  )}

                  {/* Tool calls (executed server-side) */}
                  {m.details?.tool_calls && m.details.tool_calls.length > 0 && (
                    <div style={{ marginTop: '8px', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      <strong>Backend tool calls:</strong>
                      {m.details.tool_calls.map((tc, i) => (
                        <div key={i} style={{ marginTop: '2px' }}>
                          • {tc.tool_name} — {tc.status}
                          {tc.error ? ` (${tc.error})` : ''}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Disclaimers */}
                  {m.details?.disclaimers && m.details.disclaimers.length > 0 && (
                    <div style={{ marginTop: '8px', fontSize: '0.72rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                      {m.details.disclaimers[0]}
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {isLoading && (
            <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
              <div
                style={{
                  backgroundColor: '#FAF5EA',
                  padding: '8px 14px',
                  borderRadius: 'var(--radius-sm)',
                  fontSize: '0.82rem',
                  color: 'var(--text-muted)',
                }}
              >
                Generating response...
              </div>
            </div>
          )}
        </div>

        {/* Input Row */}
        <div style={{ display: 'flex', gap: '8px', borderTop: '1px solid var(--border-line)', paddingTop: '12px', marginTop: '12px' }}>
          <input
            type="text"
            placeholder="Type your question or load description..."
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            style={{
              flex: 1,
              padding: '10px 14px',
              border: '1px solid var(--border-line)',
              borderRadius: 'var(--radius-sm)',
              fontSize: '0.88rem',
              outline: 'none',
              backgroundColor: '#FFFFFF',
            }}
          />
          <Button
            variant="primary"
            isLoading={isLoading}
            onClick={() => handleSend()}
            leftIcon={<Send size={15} />}
          >
            Send
          </Button>
        </div>
      </Card>
    </div>
  );
};
