import React from "react";
import Prism from "./Prism";

function Home() {
  const loginWithGoogle = () => {
    window.location.href = "http://localhost:8000/auth/google";
  };
  return (
    <div style={{ width: "100%", height: "100vh", position: "relative" }}>
      
      {/* Prism Background */}
      <Prism
        animationType="rotate"
        timeScale={0.5}
        height={3.5}
        baseWidth={5.5}
        scale={3.6}
        hueShift={0}
        colorFrequency={1}
        noise={0}
        glow={1}
      />

      {/* Center Content */}
      <div
        style={{
          position: "absolute",
          top: "50%",
          left: "50%",
          transform: "translate(-50%, -50%)",
          textAlign: "center",
          color: "white",
          fontFamily: "sans-serif"
        }}
      >
        <h1
  style={{
    marginBottom: "24px",
    fontWeight: "500",
    fontSize: "40px",   // increased size
    color: "white"
  }}
>
  Login with your Gmail
</h1>

        <button
          style={{
            background: "white",
            color: "black",
            border: "none",
            padding: "14px 40px",
            borderRadius: "999px",
            fontSize: "18px",
            cursor: "pointer",
            fontWeight: "500",
            boxShadow: "0 4px 10px rgba(0,0,0,0.15)",
            transition: "all 0.2s ease"
          }}
          onMouseOver={(e) => {
            e.target.style.opacity = "0.7";
            e.target.style.transform = "scale(1.05)";
          }}
          onMouseOut={(e) => {
            e.target.style.opacity = "1";
            e.target.style.transform = "scale(1)";
          }}onClick={loginWithGoogle}
        >
          Login
        </button>
      </div>

    </div>
  );
}

export default Home;