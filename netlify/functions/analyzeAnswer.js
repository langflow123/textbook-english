const fs = require('fs');
const path = require('path');

// You'll need to set this as an environment variable in Netlify
const HF_API_KEY = process.env.HUGGING_FACE_API_KEY;
const HF_API_URL = 'https://api-inference.huggingface.co/models/microsoft/DialoGPT-medium';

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
    const { userAnswer, questionIndex } = JSON.parse(event.body);
    
    // Check if the answer is off-topic (basic validation)
    if (isOffTopic(userAnswer)) {
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          feedback: 'Sorry, this is for basic English only. Please answer the question.',
          correct: false,
          correctedAnswer: ''
        })
      };
    }
    
    // Read questions to get expected answers
    const questionsPath = path.join(process.cwd(), 'public', 'questions.json');
    const questionsData = JSON.parse(fs.readFileSync(questionsPath, 'utf8'));
    const currentQuestion = questionsData.questions[questionIndex];
    
    // Simple grammar correction using basic rules
    const correctedAnswer = correctBasicGrammar(userAnswer);
    
    // Check if answer is approximately correct
    const isCorrect = checkAnswerCorrectness(userAnswer, currentQuestion.expectedAnswers);
    
    let feedback;
    if (isCorrect && correctedAnswer.toLowerCase() === userAnswer.toLowerCase()) {
      feedback = '¡Muy bien! That\'s correct!';
    } else {
      feedback = `Esta es la forma correcta: "${correctedAnswer}"`;
    }
    
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        feedback,
        correct: isCorrect,
        correctedAnswer
      })
    };
    
  } catch (error) {
    console.error('Error in analyzeAnswer:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: 'Failed to analyze answer' })
    };
  }
};

// Function to check if the answer is off-topic
function isOffTopic(answer) {
  const offTopicKeywords = [
    'hello', 'hi', 'bye', 'goodbye', 'thanks', 'thank you',
    'weather', 'politics', 'sports', 'movies', 'music'
  ];
  
  const lowerAnswer = answer.toLowerCase();
  
  // Check if it's a complete sentence related to basic English
  const basicPatterns = [
    /^(my name is|i am|i'm)/i,
    /^(i live|i'm from|i am from)/i,
    /^(i work|i am a|i'm a)/i,
    /^(it is|it's)/i,
    /^(i like|i love|my favorite)/i,
    /^(yes|no)/i
  ];
  
  const hasBasicPattern = basicPatterns.some(pattern => pattern.test(answer));
  
  // If it doesn't match basic patterns and contains off-topic words
  if (!hasBasicPattern && offTopicKeywords.some(keyword => lowerAnswer.includes(keyword))) {
    return true;
  }
  
  return false;
}

// Function to correct basic grammar
function correctBasicGrammar(answer) {
  let corrected = answer.trim();
  
  // Basic corrections
  corrected = corrected.replace(/^i /i, 'I ');
  corrected = corrected.replace(/ i /g, ' I ');
  corrected = corrected.replace(/^(\w)/, (match) => match.toUpperCase());
  
  // Add period if missing
  if (!/[.!?]$/.test(corrected)) {
    corrected += '.';
  }
  
  // Common corrections
  corrected = corrected.replace(/\bi'm\b/gi, "I'm");
  corrected = corrected.replace(/\bim\b/gi, "I'm");
  corrected = corrected.replace(/\bdont\b/gi, "don't");
  corrected = corrected.replace(/\bcant\b/gi, "can't");
  corrected = corrected.replace(/\bwont\b/gi, "won't");
  corrected = corrected.replace(/\bits\b/gi, "it's");
  
  return corrected;
}

// Function to check if the answer is approximately correct
function checkAnswerCorrectness(userAnswer, expectedAnswers) {
  const lowerUserAnswer = userAnswer.toLowerCase().trim();
  
  return expectedAnswers.some(expected => {
    const lowerExpected = expected.toLowerCase();
    return lowerUserAnswer.includes(lowerExpected) || 
           lowerUserAnswer.startsWith(lowerExpected);
  });
}
