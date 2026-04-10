import React, { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { aiApi } from '@/services/aiApi';
import { Send, Bot, User, Loader, AlertCircle } from 'lucide-react';

interface Message {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  followUp?: string[];
  timestamp: Date;
}

const AIChatWithLawyer: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '0',
      sender: 'ai',
      text: `Welcome to JusticeDesk AI Legal Assistant! 👋

I'm here to answer your questions about Indian law, constitutional rights, employment rights, consumer protection, property law, and more.

Feel free to ask any law-related question, and I'll provide detailed guidance. For complex legal matters, I recommend consulting with a qualified attorney.

What would you like to know?`,
      followUp: [
        "What are my fundamental rights?",
        "What are consumer rights?",
        "What is the right to information?"
      ],
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [apiStatus, setApiStatus] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  // Check API configuration on mount
  useEffect(() => {
    const status = aiApi.getConfig();
    if (aiApi.isMockService()) {
      setApiStatus('Demo Mode: Using mock responses (Configure API key for real AI responses)');
    } else {
      setApiStatus(`Connected: ${status.service} | Model: ${status.model}`);
    }
  }, []);

  // Auto-scroll to latest message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async (text: string = input) => {
    if (!text.trim()) return;

    // Add user message
    const userMessage: Message = {
      id: Date.now().toString(),
      sender: 'user',
      text: text.trim(),
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    try {
      // Get AI response
      const response = await aiApi.askQuestion(text);

      if (response.success && response.data) {
        const aiMessage: Message = {
          id: (Date.now() + 1).toString(),
          sender: 'ai',
          text: response.data.response,
          followUp: response.data.followUp,
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, aiMessage]);
      } else {
        toast({
          title: 'Error',
          description: response.error || 'Failed to get response',
          variant: 'destructive',
        });
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'An error occurred. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleFollowUp = (question: string) => {
    handleSendMessage(question);
  };

  return (
    <div className="p-4 lg:p-6 h-[calc(100vh-100px)] flex flex-col bg-background">
      <div className="max-w-4xl mx-auto w-full h-full flex flex-col">
        {/* Header */}
        <div className="mb-4">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-lg bg-secondary flex items-center justify-center">
              <Bot className="w-6 h-6 text-secondary-foreground" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-foreground">AI Legal Assistant</h1>
              <p className="text-sm text-muted-foreground">Ask any law-related question</p>
            </div>
          </div>

          {/* API Status Badge */}
          {apiStatus && (
            <div className={`mt-3 p-3 rounded-lg text-sm flex gap-2 items-start ${
              aiApi.isMockService()
                ? 'bg-amber-50 text-amber-900 border border-amber-200'
                : 'bg-green-50 text-green-900 border border-green-200'
            }`}>
              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>{apiStatus}</span>
            </div>
          )}
        </div>

        {/* Messages Container */}
        <div className="flex-1 overflow-y-auto space-y-4 mb-4 pr-4">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex gap-3 ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {message.sender === 'ai' && (
                <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center flex-shrink-0 mt-1">
                  <Bot className="w-4 h-4 text-secondary-foreground" />
                </div>
              )}

              <div
                className={`max-w-xl rounded-lg p-4 ${
                  message.sender === 'user'
                    ? 'bg-secondary text-secondary-foreground rounded-br-none'
                    : 'bg-card text-foreground border border-border rounded-bl-none'
                }`}
              >
                <p className="text-sm whitespace-pre-wrap">{message.text}</p>

                {/* Follow-up Questions */}
                {message.followUp && message.followUp.length > 0 && (
                  <div className="mt-3 space-y-2">
                    <p className="text-xs font-semibold text-muted-foreground">Related questions:</p>
                    {message.followUp.map((question, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleFollowUp(question)}
                        className="block w-full text-left text-xs p-2 rounded bg-muted/50 hover:bg-muted text-foreground transition-colors"
                      >
                        {question}
                      </button>
                    ))}
                  </div>
                )}

                <div className="text-xs text-muted-foreground mt-2 opacity-70">
                  {message.timestamp.toLocaleTimeString()}
                </div>
              </div>

              {message.sender === 'user' && (
                <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center flex-shrink-0 mt-1">
                  <User className="w-4 h-4 text-primary-foreground" />
                </div>
              )}
            </div>
          ))}

          {loading && (
            <div className="flex gap-3 justify-start">
              <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center flex-shrink-0 mt-1">
                <Bot className="w-4 h-4 text-secondary-foreground animate-pulse" />
              </div>
              <div className="bg-card border border-border text-foreground rounded-lg rounded-bl-none p-4 flex items-center gap-2">
                <Loader className="w-4 h-4 animate-spin" />
                <span className="text-sm">AI is thinking...</span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <Card className="border-t border-r-0 border-l-0 border-b-0 rounded-none">
          <CardContent className="p-4">
            <div className="flex gap-2">
              <Input
                placeholder="Ask your legal question..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === 'Enter' && !loading) {
                    handleSendMessage();
                  }
                }}
                disabled={loading}
                className="flex-1"
              />
              <Button
                variant="hero"
                size="icon"
                onClick={() => handleSendMessage()}
                disabled={loading || !input.trim()}
              >
                <Send className="w-4 h-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AIChatWithLawyer;
