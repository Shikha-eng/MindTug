import { GoogleGenerativeAI } from '@google/generative-ai';

class AIService {
  constructor() {
    this.gemini = null;
  }

  _initializeGemini() {
    if (!this.gemini) {
      console.log('🔍 Initializing AI Service with Gemini');
      console.log('🔍 GEMINI_API_KEY present:', !!process.env.GEMINI_API_KEY);

      if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'your_gemini_api_key_here') {
        throw new Error('Please add your Gemini API key to server/.env file');
      }

      this.gemini = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
      console.log('✅ Gemini AI initialized successfully');
    }
  }

  /**
   * Generate questions from syllabus text
   * @param {string} syllabusText - The syllabus content
   * @param {number} count - Number of questions to generate
   * @returns {Promise<Array>} Array of question objects
   */
  async generateQuestions(syllabusText, count = 5) {
    this._initializeGemini();

    const prompt = `Role: Educational Question Generator
Input: ${syllabusText}

Generate exactly ${count} educational questions based on the provided syllabus content.

Requirements:
- Questions should test understanding, not just recall
- Mix of difficulty levels (easy, medium, hard)
- Questions should be clear and concise
- Include a brief correct answer key for evaluation

Output format (JSON array):
[
  {
    "id": "q1",
    "text": "Question text here?",
    "difficulty": "easy|medium|hard",
    "correctAnswerKey": "Brief correct answer or key points",
    "topic": "Main topic of question"
  }
]

Return ONLY the JSON array, no additional text.`;

    try {
      const model = this.gemini.getGenerativeModel({ model: "gemini-2.5-flash" });
      const result = await model.generateContent(prompt);
      const text = result.response.text();

      // Extract JSON from response
      const jsonMatch = text.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      throw new Error('Failed to parse Gemini response');

    } catch (error) {
      console.error('Error generating questions:', error);
      throw new Error('Failed to generate questions: ' + error.message);
    }
  }

  /**
   * Evaluate a student's answer
   * @param {string} questionText - The question that was asked
   * @param {string} correctAnswerKey - The correct answer or key points
   * @param {string} studentAnswer - The student's answer
   * @returns {Promise<Object>} Object with score (0-100) and feedback
   */
  async evaluateAnswer(questionText, correctAnswerKey, studentAnswer) {
    this._initializeGemini();

    const prompt = `Role: Strict but Fair Teacher

Context:
Question: "${questionText}"
Expected Answer/Key Points: "${correctAnswerKey}"
Student Answer: "${studentAnswer}"

Task: Evaluate the student's answer and provide:
1. A score from 0 to 100 based on:
   - Accuracy (50%): How correct is the answer?
   - Completeness (30%): Did they cover key points?
   - Clarity (20%): Is the explanation clear?

2. Constructive feedback (2-3 sentences)

Output format (JSON):
{
  "score": 85,
  "feedback": "Great explanation of X. You correctly identified Y. However, you could improve by mentioning Z."
}

Return ONLY the JSON object, no additional text.`;

    try {
      const model = this.gemini.getGenerativeModel({ model: "gemini-2.5-flash" });
      const result = await model.generateContent(prompt);
      const text = result.response.text();

      // Extract JSON from response
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      throw new Error('Failed to parse Gemini response');

    } catch (error) {
      console.error('Error evaluating answer:', error);
      throw new Error('Failed to evaluate answer: ' + error.message);
    }
  }

  /**
   * Analyze syllabus and extract topics
   * @param {string} syllabusText - The syllabus content
   * @returns {Promise<Array>} Array of topics
   */
  async analyzeSyllabus(syllabusText) {
    this._initializeGemini();

    const prompt = `Analyze this syllabus and extract the main topics covered:

${syllabusText}

Return a JSON array of topics with brief descriptions:
[
  { "topic": "Topic Name", "description": "Brief description" }
]

Return ONLY the JSON array.`;

    try {
      const model = this.gemini.getGenerativeModel({ model: "gemini-2.5-flash" });
      const result = await model.generateContent(prompt);
      const text = result.response.text();

      const jsonMatch = text.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      throw new Error('Failed to parse Gemini response');

    } catch (error) {
      console.error('Error analyzing syllabus:', error);
      throw new Error('Failed to analyze syllabus: ' + error.message);
    }
  }
}

export default new AIService();
