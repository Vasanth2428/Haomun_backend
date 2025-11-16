const OpenAI = require('openai');
const winston = require('winston');
const { OPENAI_API_KEY, OPENAI_MODEL } = require('../config/env');

// Configure logger
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.json(),
  transports: [
    new winston.transports.Console(),
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
    new winston.transports.File({ filename: 'logs/combined.log' })
  ],
});

let openai;
try {
  if (!OPENAI_API_KEY || OPENAI_API_KEY.trim() === '' || OPENAI_API_KEY === 'sk-your-openai-api-key-here') {
    logger.warn('OpenAI API key not configured. AI features will be disabled.');
    openai = null;
  } else {
    openai = new OpenAI({
      apiKey: OPENAI_API_KEY
    });
    logger.info('OpenAI client initialized successfully');
  }
} catch (error) {
  logger.error('Failed to initialize OpenAI client:', error.message);
  openai = null;
}

// Retry logic for OpenAI API calls
const retryOpenAICall = async (operation, maxRetries = 3) => {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await operation();
    } catch (error) {
      logger.warn(`OpenAI API attempt ${attempt} failed:`, { 
        error: error.message,
        type: error.code || error.type
      });
      
      // Don't retry on certain error types
      if (error.code === 'invalid_api_key' || 
          error.type === 'invalid_request_error') {
        throw error;
      }
      
      if (attempt === maxRetries) {
        logger.error('OpenAI API failed after max retries:', { 
          error: error.message,
          attempts: maxRetries
        });
        throw error;
      }
      
      // Exponential backoff: 1s, 2s, 4s
      const delay = Math.pow(2, attempt - 1) * 1000;
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
};

const generateSummary = async (insights) => {
  if (!openai) {
    // Return a basic summary when OpenAI is not available
    const fallbackSummary = `Based on your ${insights.platform || 'competitive programming'} activity, you've shown strong problem-solving skills. Continue practicing regularly and focus on mastering core algorithms like dynamic programming, graph theory, and data structures. Consider participating in more contests to improve your timing and competitive edge.`;
    
    logger.warn('OpenAI not available, returning fallback summary');
    return fallbackSummary;
  }
  
  try {
    const prompt = `Generate a comprehensive and insightful summary of the following competitive programming data:

${JSON.stringify(insights, null, 2)}

Please provide:
1. A natural language summary highlighting key patterns and insights
2. Strengths and areas of expertise
3. Areas for improvement
4. Specific recommendations for next steps

Keep the response concise but informative.`;

    const result = await retryOpenAICall(async () => {
      const response = await openai.chat.completions.create({
        model: OPENAI_MODEL || 'gpt-4o',
        messages: [
          {
            role: 'system',
            content: 'You are an expert competitive programming analyst. Provide clear, actionable insights.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        max_tokens: 800,
        temperature: 0.7
      });
      
      return response.choices[0].message.content.trim();
    });
    
    logger.info('Summary generated successfully', {
      promptLength: prompt.length,
      resultLength: result.length
    });
    
    return result;
    
  } catch (error) {
    logger.error('Error generating summary:', {
      error: error.message,
      code: error.code,
      type: error.type
    });
    
    // Fallback summary for API failures
    return `Based on your ${insights.platform} activity, you've shown strong problem-solving skills. Consider focusing on specific algorithms like dynamic programming and graph theory to improve your competitive programming performance.`;
  }
};

const editScrollForge = async (draft, instruction) => {
  if (!openai) {
    // Return original text when OpenAI is not available
    logger.warn('OpenAI not available, returning original draft');
    return {
      newText: draft,
      error: 'AI editing service not available. Original text preserved.'
    };
  }
  
  try {
    const prompt = `You are an expert editor helping refine a competitive programming analysis.

Original draft:
${draft}

Editing instruction:
${instruction}

Please:
1. Follow the editing instruction precisely
2. Maintain the technical accuracy of any programming-related content
3. Improve clarity and flow while preserving the original meaning
4. Keep the HaoMun aesthetic and tone
5. Return only the improved text without explanations

If the instruction cannot be applied to improve the draft, return the original text.`;

    const result = await retryOpenAICall(async () => {
      const response = await openai.chat.completions.create({
        model: OPENAI_MODEL || 'gpt-4o',
        messages: [
          {
            role: 'system',
            content: 'You are a skilled editor specializing in technical content. Improve clarity and accuracy while preserving the author\'s intent.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        max_tokens: 2000,
        temperature: 0.3
      });
      
      return response.choices[0].message.content.trim();
    });
    
    logger.info('Scroll edited successfully', {
      originalLength: draft.length,
      newTextLength: result.length,
      instructionLength: instruction.length
    });
    
    return { newText: result };
    
  } catch (error) {
    logger.error('Error editing scroll:', {
      error: error.message,
      code: error.code,
      type: error.type,
      draftLength: draft.length,
      instructionLength: instruction.length
    });
    
    // Return original text if editing fails
    return {
      newText: draft,
      error: 'Failed to edit scroll with AI. Original text preserved.'
    };
  }
};

module.exports = {
  generateSummary,
  editScrollForge
};