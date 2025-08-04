const fs = require('fs');
const path = require('path');

exports.handler = async (event, context) => {
  // Set CORS headers
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS'
  };

  // Handle OPTIONS request for CORS
  if (event.httpMethod === 'OPTIONS') {
    return {
      statusCode: 200,
      headers,
      body: ''
    };
  }

  try {
    const { index } = JSON.parse(event.body);
    
    // Read questions from JSON file
    const questionsPath = path.join(process.cwd(), 'public', 'questions.json');
    const questionsData = JSON.parse(fs.readFileSync(questionsPath, 'utf8'));
    
    const questions = questionsData.questions;
    
    // Validate index
    if (index < 0 || index >= questions.length) {
      return {
        statusCode: 400,
        headers,
        body: JSON.stringify({ error: 'Invalid question index' })
      };
    }
    
    const currentQuestion = questions[index];
    
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        question: currentQuestion.question,
        translation: currentQuestion.translation,
        audio: currentQuestion.audio,
        totalQuestions: questions.length
      })
    };
    
  } catch (error) {
    console.error('Error in getQuestion:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: 'Failed to get question' })
    };
  }
};
