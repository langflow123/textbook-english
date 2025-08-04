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
    const { correctAnswers, totalQuestions } = JSON.parse(event.body);
    
    const percentage = ((correctAnswers / totalQuestions) * 100).toFixed(2);
    
    // Here you could save the score to a database if needed
    // For now, we'll just return the calculated percentage
    
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        percentage,
        correctAnswers,
        totalQuestions,
        message: `¡Felicitaciones! You completed the basic English quiz with ${percentage}% correct answers.`
      })
    };
    
  } catch (error) {
    console.error('Error in trackScore:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: 'Failed to track score' })
    };
  }
};
