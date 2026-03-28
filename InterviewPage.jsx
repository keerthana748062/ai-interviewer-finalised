import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Mic, ArrowRight, Video, Radio } from "lucide-react";
import avatarVideoUrl from "../assets/avatar.mp4";

function InterviewPage() {
  const [questionText, setQuestionText] = useState("Loading question...");
  const [liveAnswer, setLiveAnswer] = useState("Your answer will appear here...");
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [avatarStatus, setAvatarStatus] = useState("AI is ready");
  
  const currentAnswerRef = useRef("");
  const recognitionRef = useRef(null);
  const videoRef = useRef(null);
  const navigate = useNavigate();

  const sessionId = localStorage.getItem("sessionId");

  // Load first question
  useEffect(() => {
    if (!sessionId) {
      navigate("/"); // Redirect if no session
      return;
    }
    const savedQuestion = localStorage.getItem("question");
    if (savedQuestion) {
      setQuestionText(savedQuestion);
    } else {
      setQuestionText("Tell me about yourself");
    }

    // Attempt to load video logic cleanly on mount
    const handleVoicesChanged = () => {
      console.log("Voices loaded:", speechSynthesis.getVoices().length);
    };
    speechSynthesis.onvoiceschanged = handleVoicesChanged;

    return () => {
      speechSynthesis.cancel();
      if (recognitionRef.current) recognitionRef.current.stop();
    };
  }, [navigate, sessionId]);

  // Handle Text-to-Speech
  const speak = (text) => {
    if (!text) return;

    speechSynthesis.cancel();

    const speech = new SpeechSynthesisUtterance(text);
    const voices = speechSynthesis.getVoices();
    const femaleVoice = voices.find(v =>
      v.name.toLowerCase().includes("female") ||
      v.name.toLowerCase().includes("zira") ||
      v.name.toLowerCase().includes("samantha") ||
      v.name.toLowerCase().includes("google")
    );

    speech.voice = femaleVoice || voices[0];
    speech.rate = 0.95;
    speech.pitch = 1.2;

    setIsSpeaking(true);
    setAvatarStatus("AI is speaking...");

    if (videoRef.current) {
      videoRef.current.currentTime = 0;
      videoRef.current.play().catch(() => console.log("Video auto-play blocked"));
    }

    speech.onend = () => {
      setIsSpeaking(false);
      setAvatarStatus("Listening...");
      if (videoRef.current) videoRef.current.pause();
    };

    speechSynthesis.speak(speech);
  };

  // Handle Speech-to-Text
  const startListening = () => {
    if (!('webkitSpeechRecognition' in window)) {
      alert("Speech recognition not supported in this browser");
      return;
    }

    const recognition = new window.webkitSpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onstart = () => {
      setIsListening(true);
    };

    recognition.onresult = (event) => {
      let transcript = "";
      for (let i = 0; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }
      currentAnswerRef.current = transcript;
      setLiveAnswer(transcript);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognitionRef.current = recognition;
    recognition.start();
  };

  // Submit Answer
  const submitAnswer = async () => {
    const answer = currentAnswerRef.current.trim();
    if (!answer) {
      alert("Please provide an answer");
      return false;
    }

    try {
      await fetch("http://localhost:3000/api/interview/submit-answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, answer })
      });
      return true;
    } catch (err) {
      console.error(err);
      return false; // Assuming dummy backend, we might just proceed anyway
    }
  };

  const getNextQuestion = async () => {
    try {
      const res = await fetch("http://localhost:3000/api/interview/next-question", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId })
      });
      return await res.json();
    } catch (err) {
      console.error(err);
      return { completed: true }; // complete on error
    }
  };

  // Logic Handlers
  const handleMicClick = () => {
    if (!isListening && !isSpeaking) {
      speak(questionText);
      setTimeout(() => {
        startListening();
      }, 2000);
    } else if (isListening) {
      if (recognitionRef.current) recognitionRef.current.stop();
    }
  };

  const handleNextClick = async () => {
    if (recognitionRef.current) recognitionRef.current.stop();

    const success = await submitAnswer();
    if (!success) return; // user needs to speak more

    const data = await getNextQuestion();

    if (data.completed) {
      navigate("/result");
      return;
    }

    setQuestionText(data.question);
    speak(data.question);
    currentAnswerRef.current = "";
    setLiveAnswer("Your answer will appear here...");
  };

  return (
    <div className="interview-wrapper-pro">
      {/* HEADER */}
      <div className="interview-header-pro">
        <div className="header-logo">
          AI <span>Interviewer</span>
        </div>
        <div className="live-indicator">
          <div className="live-dot"></div>
          LIVE SESSION
        </div>
      </div>

      <div className="main-container-pro">
        {/* VIDEO SIDE */}
        <div className={`video-panel-pro ${isSpeaking ? "speaking" : ""}`}>
          <video id="avatarVideo" muted loop ref={videoRef}>
            <source src={avatarVideoUrl} type="video/mp4" />
          </video>
          <div className="video-overlay-status">
            {isSpeaking ? <Video size={18} /> : <Radio size={18} />}
            {avatarStatus}
          </div>
        </div>

        {/* INTERACTION SIDE */}
        <div className="interaction-panel-pro">
          {/* QUESTION */}
          <div className="card-pro question-card-pro">
            <h3>Current Question</h3>
            <p id="questionText">{questionText}</p>
          </div>

          {/* ANSWER */}
          <div className="card-pro answer-card-pro">
            <h3>Your Response</h3>
            <div className="answer-text-pro">
              {liveAnswer}
              {isListening && <span className="typing-indicator"></span>}
            </div>

            {/* CONTROLS */}
            <div className="controls-pro">
              <button 
                className={`mic-btn-pro ${isListening ? "listening" : ""}`} 
                onClick={handleMicClick}
              >
                <Mic size={20} />
                {isListening ? "Listening..." : "Start Speaking"}
              </button>
              <button className="next-btn-pro" onClick={handleNextClick}>
                Next Question <ArrowRight size={20} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default InterviewPage;
