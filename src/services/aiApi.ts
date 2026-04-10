/**
 * AI Legal Assistant API Service - Enhanced with Real API Integration
 * Supports OpenAI, Anthropic (Claude), Google Gemini, or Mock fallback
 */

import { aiConfig, validateAIConfig } from '@/config/aiConfig';

interface AIResponse {
  success: boolean;
  data?: {
    response: string;
    followUp?: string[];
  };
  error?: string;
}

// Mock knowledge base (fallback when API is not configured)
const mockLegalKnowledgeBase: Record<string, { response: string; followUp: string[] }> = {
  "what are my fundamental rights": {
    response: `Your fundamental rights are protected under the Constitution of India (Part III, Articles 12-35). These include:

1. **Right to Equality**: Equal protection under law, no discrimination based on caste, religion, sex, or place of birth.
2. **Right to Freedom**: Freedom of speech, assembly, movement, and profession.
3. **Right Against Exploitation**: Protection against forced labor, child labor, and trafficking.
4. **Right to Freedom of Religion**: Freedom to practice any religion.
5. **Right to Constitutional Remedies**: Right to approach courts for protection of rights.`,
    followUp: [
      "How can I file a case if my rights are violated?",
      "What is the Right to Information?",
      "What are consumer rights?"
    ]
  },

  "what is the right to information": {
    response: `The Right to Information (RTI) is your fundamental right to access information held by government bodies. You can request any information about government activities. Responses must be provided within 30 days. Fees are minimal (₹10 for documents).`,
    followUp: [
      "How do I file an RTI request?",
      "What if my RTI request is rejected?",
      "Can I appeal an RTI decision?"
    ]
  },

  "what are my employment rights": {
    response: `As an employee, you have rights including: timely wage payment, minimum wages, safe working conditions, reasonable working hours (max 48 hours/week), paid leave, protection from exploitation, and protection against unfair dismissal.`,
    followUp: [
      "What should I do if I'm not paid wages?",
      "How do I report workplace harassment?",
      "What is unfair dismissal?"
    ]
  },

  "what are my property rights": {
    response: `Property rights include: right to purchase and sell property, protection from unlawful takeover, tenant rights (peaceful enjoyment, notice before eviction, protection against arbitrary increases), right to bequeath through will, and protection in property disputes.`,
    followUp: [
      "How do I register property?",
      "What is a property dispute and how to resolve it?",
      "What are tenant rights?"
    ]
  },

  "what are consumer rights": {
    response: `Under Consumer Protection Act 2019, you have: right to safety, right to information about products/services, right to choose, right to be heard, right to seek redressal, and right to consumer education.`,
    followUp: [
      "How do I file a consumer complaint?",
      "What is a product warranty?",
      "How do I get compensation for defective products?"
    ]
  },

  "difference between bail and custody": {
    response: `**Bail**: Temporary release from police custody while investigations continue. You're released on a promise to appear in court.

**Custody**: Detention with police during investigation. You remain in custody and cannot leave.

Bail is typically granted for less serious crimes, while custody is used for serious crimes.`,
    followUp: [
      "How do I apply for bail?",
      "What happens if I violate bail conditions?",
      "What are my rights during police custody?"
    ]
  },

  "what are my rights after arrest": {
    response: `After arrest, you have important rights including: right to be informed of the offense, right to remain silent, right to legal representation, right to know charges, right to be produced before magistrate within 24 hours, right to bail, and right against torture.`,
    followUp: [
      "How long can police hold me without charges?",
      "Can I refuse to answer police questions?",
      "How do I get a lawyer?"
    ]
  },
};

/**
 * Call OpenAI API
 */
async function callOpenAI(question: string): Promise<AIResponse> {
  try {
    const config = aiConfig.openai;
    const response = await fetch(`${config.endpoint}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model: config.model,
        messages: [
          {
            role: 'system',
            content: aiConfig.systemPrompt,
          },
          {
            role: 'user',
            content: `${question}\n\nPlease provide a comprehensive answer with follow-up suggestions if applicable.`,
          },
        ],
        temperature: 0.7,
        max_tokens: 800,
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      return {
        success: false,
        error: error.error?.message || 'OpenAI API error',
      };
    }

    const data = await response.json();
    const message = data.choices[0]?.message?.content || '';

    return {
      success: true,
      data: {
        response: message,
        followUp: generateFollowUpQuestions(question),
      },
    };
  } catch (error) {
    return {
      success: false,
      error: `OpenAI API call failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
    };
  }
}

/**
 * Call Anthropic Claude API
 */
async function callAnthropicClaude(question: string): Promise<AIResponse> {
  try {
    const config = aiConfig.anthropic;
    const response = await fetch(`${config.endpoint}/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': config.apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: config.model,
        max_tokens: 800,
        system: aiConfig.systemPrompt,
        messages: [
          {
            role: 'user',
            content: `${question}\n\nPlease provide a comprehensive answer with follow-up suggestions if applicable.`,
          },
        ],
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      return {
        success: false,
        error: error.error?.message || 'Anthropic API error',
      };
    }

    const data = await response.json();
    const message = data.content[0]?.text || '';

    return {
      success: true,
      data: {
        response: message,
        followUp: generateFollowUpQuestions(question),
      },
    };
  } catch (error) {
    return {
      success: false,
      error: `Anthropic API call failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
    };
  }
}

/**
 * Call Google Gemini API
 */
async function callGoogleGemini(question: string): Promise<AIResponse> {
  try {
    const config = aiConfig.gemini;
    const response = await fetch(
      `${config.endpoint}/${config.model}:generateContent?key=${config.apiKey}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: `${aiConfig.systemPrompt}\n\nUser question: ${question}`,
                },
              ],
            },
          ],
          generationConfig: {
            maxOutputTokens: 800,
            temperature: 0.7,
          },
        }),
      }
    );

    if (!response.ok) {
      const error = await response.json();
      return {
        success: false,
        error: error.error?.message || 'Gemini API error',
      };
    }

    const data = await response.json();
    const message = data.candidates[0]?.content?.parts[0]?.text || '';

    return {
      success: true,
      data: {
        response: message,
        followUp: generateFollowUpQuestions(question),
      },
    };
  } catch (error) {
    return {
      success: false,
      error: `Gemini API call failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
    };
  }
}

/**
 * Use mock service (fallback when no API is configured)
 */
function useMockService(question: string): AIResponse {
  const lowerQuestion = question.toLowerCase();
  
  // Find matching response from knowledge base
  for (const [key, value] of Object.entries(mockLegalKnowledgeBase)) {
    if (lowerQuestion.includes(key.split(' ')[0]) || lowerQuestion.includes(key)) {
      return {
        success: true,
        data: {
          response: value.response,
          followUp: value.followUp,
        },
      };
    }
  }

  // Default response if no match found
  return {
    success: true,
    data: {
      response: `I'm your AI Legal Assistant. I can help you with questions about Indian law including:
- Constitutional rights and freedoms
- Employment and labor rights
- Property rights and disputes
- Consumer rights and protection
- Criminal procedure and arrest rights
- RTI (Right to Information)
- Many other legal topics

Please ask me a specific legal question, and I'll provide detailed information. For complex legal matters, always consult with a qualified lawyer.`,
      followUp: [
        "What are my fundamental rights?",
        "What are consumer rights?",
        "What is the right to information?",
      ],
    },
  };
}

/**
 * Generate follow-up questions based on the main question
 */
function generateFollowUpQuestions(question: string): string[] {
  const suggestions: Record<string, string[]> = {
    rights: [
      "How can I enforce my rights?",
      "What legal remedies are available?",
      "Can I file a case in court?"
    ],
    employment: [
      "How do I file a labor complaint?",
      "What compensation am I entitled to?",
      "Can I appeal a decision?"
    ],
    property: [
      "How do I register my property?",
      "What about property inheritance?",
      "How do I resolve a property dispute?"
    ],
    consumer: [
      "How do I file a consumer complaint?",
      "What compensation can I seek?",
      "What is the timeline for resolution?"
    ],
    police: [
      "What are my rights during arrest?",
      "How long can I be detained?",
      "Can I refuse to answer questions?"
    ],
    information: [
      "How do I file an RTI request?",
      "What if my request is rejected?",
      "How long does it take?"
    ],
  };

  const lowerQuestion = question.toLowerCase();
  for (const [keyword, questions] of Object.entries(suggestions)) {
    if (lowerQuestion.includes(keyword)) {
      return questions;
    }
  }

  return [
    "Can you provide more details?",
    "What are my next steps?",
    "Should I consult a lawyer?"
  ];
}

/**
 * Main API method - Routes to appropriate service
 */
export const aiApi = {
  async askQuestion(question: string): Promise<AIResponse> {
    // Validate configuration
    const validation = validateAIConfig();
    
    // Add small delay for UI responsiveness
    await new Promise(resolve => setTimeout(resolve, 800));

    // Use appropriate service based on configuration
    if (!validation.valid || aiConfig.service === 'mock') {
      console.log('Using mock AI service (configure API key for real responses)');
      return useMockService(question);
    }

    // Route to appropriate API
    switch (aiConfig.service) {
      case 'openai':
        return await callOpenAI(question);
      case 'anthropic':
        return await callAnthropicClaude(question);
      case 'gemini':
        return await callGoogleGemini(question);
      default:
        return useMockService(question);
    }
  },

  /**
   * Get current configuration status
   */
  getConfig() {
    return {
      service: aiConfig.service,
      configured: aiConfig.isConfigured(),
      endpoint: aiConfig[aiConfig.service]?.endpoint,
      model: aiConfig[aiConfig.service]?.model,
    };
  },

  /**
   * Check if using mock service
   */
  isMockService(): boolean {
    return aiConfig.useMockService();
  },
};
