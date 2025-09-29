// src/Auth.jsx
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  sendPasswordResetEmail 
} from "firebase/auth";
import { auth, db } from "./firebase.js";
import { setDoc, doc } from "firebase/firestore";
import "./Auth.css";

const Auth = () => {
  const navigate = useNavigate();

  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [role, setRole] = useState("Authority");
  const [otp, setOtp] = useState("");
  const [enableOTP, setEnableOTP] = useState(false);
  const [error, setError] = useState("");
  const [selectedLanguage, setSelectedLanguage] = useState("en");
  const [translations, setTranslations] = useState({});
  const [isTranslating, setIsTranslating] = useState(false);

  // Available languages
  const languages = [
    { code: "en", name: "English" },
    { code: "es", name: "Español" },
    { code: "fr", name: "Français" },
    { code: "de", name: "Deutsch" },
    { code: "it", name: "Italiano" },
    { code: "pt", name: "Português" },
    { code: "ru", name: "Русский" },
    { code: "ja", name: "日本語" },
    { code: "ko", name: "한국어" },
    { code: "zh", name: "中文" },
    { code: "ar", name: "العربية" },
    { code: "hi", name: "हिन्दी" },
    { code: "bn", name: "বাংলা" },
    { code: "ta", name: "தமிழ்" },
    { code: "te", name: "తెలుగు" },
    { code: "ml", name: "മലയാളം" },
    { code: "gu", name: "ગુજરાતી" },
    { code: "kn", name: "ಕನ್ನಡ" },
    { code: "or", name: "ଓଡ଼ିଆ" },
    { code: "pa", name: "ਪੰਜਾਬੀ" }
  ];

  // Default English text
  const defaultTexts = {
    JalRakshak: "JalRakshak",
    Rakshak : "Rakshak",
    welcomeBack: "Welcome Back!",
    createAccount: "Create Account",
    loginSubtitle: "Login to your account",
    signupSubtitle: "Sign up to get started",
    authority: "Authority",
    volunteer: "Volunteer", 
    researcher: "Researcher",
    emailPlaceholder: "Email or Username",
    passwordPlaceholder: "Password",
    confirmPasswordPlaceholder: "Confirm Password",
    twoFactorAuth: "Two-Factor Authentication OTP",
    otpPlaceholder: "Enter OTP",
    loginBtn: "LOGIN",
    signupBtn: "SIGN UP",
    forgotPassword: "Forgot Password?",
    contactSupport: "Contact Support",
    noAccount: "Don't have an account?",
    signUpLink: "Sign Up",
    haveAccount: "Already have an account?",
    loginLink: "Login",
    language: "Language",
    loginSuccessful: "Login successful!",
    signupSuccessful: "Signup successful!",
    passwordMismatch: "Passwords do not match",
    invalidOTP: "Invalid OTP!",
    enterEmailFirst: "Please enter your email first!",
    resetLinkSent: "Password reset link sent to your email!"
  };

  // Translation function using Google Translate API (you can replace with any translation service)
  const translateText = async (text, targetLang) => {
    if (targetLang === "en") return text;
    
    try {
      // Using a free translation API (MyMemory)
      const response = await fetch(
  `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=en|${targetLang}`
    );

      const data = await response.json();
      return data.responseData.translatedText || text;
    } catch (error) {
      console.error("Translation error:", error);
      return text; // Return original text if translation fails
    }
  };

  // Translate all texts
  const translateAllTexts = async (targetLang) => {
    if (targetLang === "en") {
      setTranslations(defaultTexts);
      return;
    }

    setIsTranslating(true);
    const translatedTexts = {};
    
    for (const [key, text] of Object.entries(defaultTexts)) {
      translatedTexts[key] = await translateText(text, targetLang);
    }
    
    setTranslations(translatedTexts);
    setIsTranslating(false);
  };

  // Handle language change
  const handleLanguageChange = (e) => {
    const newLang = e.target.value;
    setSelectedLanguage(newLang);
    translateAllTexts(newLang);
  };

  // Initialize translations on component mount
  useEffect(() => {
    setTranslations(defaultTexts);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, email, password);

        if (enableOTP && otp !== "123456") {  // Demo OTP check
          setError(translations.invalidOTP || "Invalid OTP!");
          return;
        }
 navigate("/");  // Change "/homepage" to your route
} else {
  if (password !== confirmPassword) {
    setError(translations.passwordMismatch || "Passwords do not match");
    return;
  }
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;

        await setDoc(doc(db, "users", user.uid), {
          email: user.email,
          role,
          createdAt: new Date(),
        });

        // Navigate to homepage after successful signup
      navigate("/");  // <-- This line redirects user
    }
    } catch (err) {
      setError(err.message);
    }
  };

  const handleForgotPassword = async () => {
    if (!email) {
      alert(translations.enterEmailFirst || "Please enter your email first!");
      return;
    }
    try {
      await sendPasswordResetEmail(auth, email);
      alert(translations.resetLinkSent || "Password reset link sent to your email!");
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="auth-container">
      <div className="quote-section">
    <h1>"Your Post, Someone’s Lifeline - JalRakshak Listens."</h1>
    <p>Join us in safeguarding our blue planet </p>
  </div>
      <div className="auth-card">
        {/* Language Selector */}
        <div className="language-selector">
          <label htmlFor="language-select">{translations.language || "Language"}:</label>
          <select 
            id="language-select"
            value={selectedLanguage} 
            onChange={handleLanguageChange}
            disabled={isTranslating}
          >
            {languages.map(lang => (
              <option key={lang.code} value={lang.code}>
                {lang.name}
              </option>
            ))}
          </select>
          {isTranslating && <span className="translating">Translating...</span>}
        </div>

        <h1 className="logo">
          🌊 {translations.oceanwatch || "Jal"}
          <span>{translations.watch || "Rakshak"}</span>
        </h1>
        <h2>{isLogin ? translations.welcomeBack : translations.createAccount}</h2>
        <p>{isLogin ? translations.loginSubtitle : translations.signupSubtitle}</p>

        {error && <p className="error">{error}</p>}

        <form onSubmit={handleSubmit}>
          {/* Role select */}
          <select value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="Authority">{translations.authority}</option>
            <option value="Volunteer">{translations.volunteer}</option>
            <option value="Researcher">{translations.researcher}</option>
          </select>

          <input 
            type="email" 
            placeholder={translations.emailPlaceholder}
            value={email}
            onChange={(e) => setEmail(e.target.value)} 
          />
          <input 
            type="password" 
            placeholder={translations.passwordPlaceholder}
            value={password}
            onChange={(e) => setPassword(e.target.value)} 
          />

          {!isLogin && (
            <input 
              type="password" 
              placeholder={translations.confirmPasswordPlaceholder}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)} 
            />
          )}

          {/* OTP toggle */}
          {isLogin && (
            <div className="otp-row">
              <input 
                type="checkbox" 
                checked={enableOTP}
                onChange={() => setEnableOTP(!enableOTP)} 
              />
              <label>{translations.twoFactorAuth}</label>
            </div>
          )}

          {enableOTP && (
            <input 
              type="text" 
              placeholder={translations.otpPlaceholder}
              value={otp}
              onChange={(e) => setOtp(e.target.value)} 
            />
          )}

          <button type="submit" className="login-btn">
            {isLogin ? translations.loginBtn : translations.signupBtn}
          </button>
        </form>

        {isLogin && (
          <div className="support-links">
            <span onClick={handleForgotPassword}>{translations.forgotPassword}</span>
            <span>{translations.contactSupport}</span>
          </div>
        )}

        <div className="footer">
          {isLogin ? (
            <p>{translations.noAccount} <span onClick={() => setIsLogin(false)}>{translations.signUpLink}</span></p>
          ) : (
            <p>{translations.haveAccount} <span onClick={() => setIsLogin(true)}>{translations.loginLink}</span></p>
          )}
        </div>
      </div>
    </div>
  );
};

export default Auth;