document.addEventListener("DOMContentLoaded", () => {
    const questionElement = document.getElementById("question");
    const audioElement = document.getElementById("audio");
    const translateButton = document.getElementById("translate-btn");
    const translationElement = document.getElementById("translation");
    const userAnswerInput = document.getElementById("user-answer");
    const submitButton = document.getElementById("submit-btn");
    const feedbackElement = document.getElementById("feedback");

    let currentQuestionIndex = 0;
    let correctAnswers = 0;
    let totalQuestions = 0;
    let questionsData = null;

    const fetchQuestion = async () => {
        try {
            const response = await fetch("/.netlify/functions/getQuestion", {
                method: "POST",
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ index: currentQuestionIndex }),
            });
            const data = await response.json();

            if (data.error) {
                console.error('Error from server:', data.error);
                return;
            }

            questionElement.textContent = data.question;
            translationElement.textContent = data.translation;
            translationElement.style.display = "none";
            
            // Set audio source and auto-play
            audioElement.src = data.audio;
            audioElement.load(); // Reload the audio element
            
            // Auto-play audio when question loads
            try {
                await audioElement.play();
            } catch (audioError) {
                console.log('Auto-play blocked by browser. User interaction required.');
                // Show a play button or instruction if auto-play fails
                audioElement.controls = true;
            }
            
            // Clear previous feedback
            feedbackElement.textContent = '';
            
        } catch (error) {
            console.error("Error fetching question:", error);
            questionElement.textContent = "Error loading question. Please refresh the page.";
        }
    };

    const analyzeAnswer = async (userAnswer) => {
        try {
            // Show loading feedback
            feedbackElement.textContent = "Analyzing your answer...";
            
            const response = await fetch("/.netlify/functions/analyzeAnswer", {
                method: "POST",
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ userAnswer, questionIndex: currentQuestionIndex }),
            });
            const data = await response.json();

            if (data.error) {
                feedbackElement.textContent = "Error analyzing answer. Please try again.";
                return;
            }

            feedbackElement.textContent = data.feedback;
            if (data.correct) correctAnswers++;
            totalQuestions++;

            // Wait 3 seconds before moving to next question
            setTimeout(() => {
                currentQuestionIndex++;
                if (currentQuestionIndex < 10) { // Changed from 60 to 10 for demo
                    fetchQuestion();
                } else {
                    showFinalScore();
                }
            }, 3000);
            
        } catch (error) {
            console.error("Error analyzing answer:", error);
            feedbackElement.textContent = "Error analyzing answer. Please try again.";
        }
    };

    const showFinalScore = async () => {
        try {
            const response = await fetch("/.netlify/functions/trackScore", {
                method: "POST",
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ correctAnswers, totalQuestions }),
            });
            const data = await response.json();
            
            questionElement.textContent = `Quiz Complete!`;
            feedbackElement.innerHTML = `
                <h3>${data.message}</h3>
                <p>Correct answers: ${data.correctAnswers}/${data.totalQuestions}</p>
                <p>Score: ${data.percentage}%</p>
                <button onclick="location.reload()" style="margin-top: 20px;">Take Quiz Again</button>
            `;
            
            // Hide elements
            audioElement.style.display = "none";
            translateButton.style.display = "none";
            userAnswerInput.style.display = "none";
            submitButton.style.display = "none";
            translationElement.style.display = "none";
            
        } catch (error) {
            console.error("Error tracking score:", error);
            const percentage = ((correctAnswers / totalQuestions) * 100).toFixed(2);
            questionElement.textContent = `Quiz Complete! Your score: ${percentage}%`;
        }
    };

    // Event listeners
    translateButton.addEventListener("click", () => {
        if (translationElement.style.display === "none") {
            translationElement.style.display = "block";
            translateButton.textContent = "Hide Translation";
        } else {
            translationElement.style.display = "none";
            translateButton.textContent = "Show Translation";
        }
    });

    submitButton.addEventListener("click", () => {
        const userAnswer = userAnswerInput.value.trim();
        if (!userAnswer) {
            feedbackElement.textContent = "Please enter an answer before submitting.";
            return;
        }
        analyzeAnswer(userAnswer);
        userAnswerInput.value = "";
    });

    // Allow Enter key to submit answer
    userAnswerInput.addEventListener("keypress", (e) => {
        if (e.key === "Enter") {
            submitButton.click();
        }
    });

    // Initialize the quiz
    fetchQuestion();
});
