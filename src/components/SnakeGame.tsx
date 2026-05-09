'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import './SnakeGame.css';

interface Point {
  x: number;
  y: number;
}

const GRID_SIZE = 20;
const CANVAS_SIZE = 400;
const INITIAL_SNAKE: Point[] = [
  { x: 10, y: 10 },
  { x: 10, y: 11 },
  { x: 10, y: 12 },
];
const INITIAL_DIRECTION = 'UP';
const GAME_SPEED = 100;

const SnakeGame: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [snake, setSnake] = useState<Point[]>(INITIAL_SNAKE);
  const [food, setFood] = useState<Point>({ x: 5, y: 5 });
  const [direction, setDirection] = useState<string>(INITIAL_DIRECTION);
  const [gameOver, setGameOver] = useState<boolean>(false);
  const [score, setScore] = useState<number>(0);
  const [achievementUnlocked, setAchievementUnlocked] = useState<boolean>(false);
  const [showAchievement, setShowAchievement] = useState<boolean>(false);
  const [completedAchievements, setCompletedAchievements] = useState<string[]>([]);
  const [currentAchievementName, setCurrentAchievementName] = useState<string>('');

  const generateFood = useCallback((currentSnake: Point[]): Point => {
    let newFood: Point;
    while (true) {
      newFood = {
        x: Math.floor(Math.random() * (CANVAS_SIZE / GRID_SIZE)),
        y: Math.floor(Math.random() * (CANVAS_SIZE / GRID_SIZE)),
      };
      // Check if food is on snake body
      const isOnSnake = currentSnake.some(
        (segment) => segment.x === newFood.x && segment.y === newFood.y
      );
      if (!isOnSnake) break;
    }
    return newFood;
  }, []);

  const resetGame = () => {
    setSnake(INITIAL_SNAKE);
    setDirection(INITIAL_DIRECTION);
    setGameOver(false);
    setScore(0);
    setFood(generateFood(INITIAL_SNAKE));
    setShowAchievement(false);
  };

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    switch (e.key) {
      case 'ArrowUp':
      case 'w':
      case 'W':
        if (direction !== 'DOWN') setDirection('UP');
        break;
      case 'ArrowDown':
      case 's':
      case 'S':
        if (direction !== 'UP') setDirection('DOWN');
        break;
      case 'ArrowLeft':
      case 'a':
      case 'A':
        if (direction !== 'RIGHT') setDirection('LEFT');
        break;
      case 'ArrowRight':
      case 'd':
      case 'D':
        if (direction !== 'LEFT') setDirection('RIGHT');
        break;
    }
  }, [direction]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  // GTP Integration: Wallet Detection
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const wallet = params.get("wallet");

    if (!wallet) {
      // Check if we already have it in localStorage to avoid infinite redirects during local dev
      const savedWallet = localStorage.getItem("phantom_wallet");
      if (!savedWallet && typeof window !== 'undefined' && !window.location.hostname.includes('localhost')) {
        window.location.href = 
          "https://gtp-dusky.vercel.app?redirect=" + 
          encodeURIComponent(window.location.href);
      }
    } else {
      localStorage.setItem("phantom_wallet", wallet);
    }
  }, []);

  const triggerAchievement = useCallback(async (achievementId: string, displayName: string) => {
    // Check both state and localStorage to prevent duplicate calls
    const completedInStorage = localStorage.getItem(`gtp_achievement_${achievementId}`);
    if (completedAchievements.includes(achievementId) || completedInStorage) {
      // If it's in storage but not state, sync it
      if (completedInStorage && !completedAchievements.includes(achievementId)) {
        setCompletedAchievements(prev => [...prev, achievementId]);
      }
      return;
    }

    const wallet = localStorage.getItem("phantom_wallet");
    if (!wallet) {
      console.warn("Achievement triggered but no wallet found.");
      return;
    }

    try {
      // Update UI immediately
      setCurrentAchievementName(displayName);
      setShowAchievement(true);
      
      // Update state and persistence
      setCompletedAchievements(prev => [...prev, achievementId]);
      localStorage.setItem(`gtp_achievement_${achievementId}`, 'true');
      
      // Auto-hide after 5 seconds
      setTimeout(() => setShowAchievement(false), 5000);

      // Call GTP Backend
      const response = await fetch("https://gtp-backend-production-7380.up.railway.app/achievement/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          apiKey: "gtp_snake_game_1778361693318",
          playerWallet: wallet,
          achievementId: achievementId
        })
      });

      if (!response.ok) {
        throw new Error(`GTP Backend responded with ${response.status}`);
      }
      
      console.log(`Achievement ${achievementId} triggered successfully`);
    } catch (error) {
      console.error("Failed to trigger achievement:", error);
    }
  }, [completedAchievements]);

  useEffect(() => {
    if (gameOver) return;

    const moveSnake = () => {
      const newSnake = [...snake];
      const head = { ...newSnake[0] };

      switch (direction) {
        case 'UP': head.y -= 1; break;
        case 'DOWN': head.y += 1; break;
        case 'LEFT': head.x -= 1; break;
        case 'RIGHT': head.x += 1; break;
      }

      // Check collision with walls
      if (
        head.x < 0 ||
        head.x >= CANVAS_SIZE / GRID_SIZE ||
        head.y < 0 ||
        head.y >= CANVAS_SIZE / GRID_SIZE
      ) {
        setGameOver(true);
        return;
      }

      // Check collision with self
      if (newSnake.some((segment) => segment.x === head.x && segment.y === head.y)) {
        setGameOver(true);
        return;
      }

      newSnake.unshift(head);

      // Check if food is eaten
      if (head.x === food.x && head.y === food.y) {
        const newScore = score + 1;
        setScore(newScore);
        setFood(generateFood(newSnake));

        // Achievement Logic: Only "Obur" (5 apples)
        if (newScore === 5) {
          triggerAchievement('Obur', 'Obur! (5 Elma)');
        }
      } else {
        newSnake.pop();
      }

      setSnake(newSnake);
    };

    const gameInterval = setInterval(moveSnake, GAME_SPEED);
    return () => clearInterval(gameInterval);
  }, [snake, direction, food, gameOver, score, achievementUnlocked, generateFood]);

  useEffect(() => {
    const context = canvasRef.current?.getContext('2d');
    if (!context) return;

    // Clear canvas
    context.fillStyle = '#21044d';
    context.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);

    // Draw grid lines (subtle)
    context.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    context.lineWidth = 1;
    for (let i = 0; i <= CANVAS_SIZE; i += GRID_SIZE) {
      context.beginPath();
      context.moveTo(i, 0);
      context.lineTo(i, CANVAS_SIZE);
      context.stroke();
      context.beginPath();
      context.moveTo(0, i);
      context.lineTo(CANVAS_SIZE, i);
      context.stroke();
    }

    // Draw snake
    context.fillStyle = '#39db67';
    context.shadowBlur = 10;
    context.shadowColor = '#39db67';
    snake.forEach((segment, index) => {
      // Snake head slightly different or just glowing
      if (index === 0) {
        context.fillStyle = '#52ff8a';
      } else {
        context.fillStyle = '#39db67';
      }
      context.fillRect(
        segment.x * GRID_SIZE + 1,
        segment.y * GRID_SIZE + 1,
        GRID_SIZE - 2,
        GRID_SIZE - 2
      );
    });

    // Draw food
    context.fillStyle = '#ff4d4d'; // Red for food or same neon? Prompt said neon green for both.
    // "neon green (#39db67) for the snake and food"
    context.fillStyle = '#39db67';
    context.shadowColor = '#39db67';
    context.shadowBlur = 15;
    context.beginPath();
    context.arc(
      food.x * GRID_SIZE + GRID_SIZE / 2,
      food.y * GRID_SIZE + GRID_SIZE / 2,
      GRID_SIZE / 3,
      0,
      Math.PI * 2
    );
    context.fill();
    
    // Reset shadow for other drawings
    context.shadowBlur = 0;

  }, [snake, food]);

  return (
    <div className="snake-game-container">
      <div className="game-header">
        <div className="score-board">
          <span className="score-label">SCORE</span>
          <span className="score-value">{score}</span>
        </div>
      </div>

      <div className="canvas-wrapper">
        <canvas
          ref={canvasRef}
          width={CANVAS_SIZE}
          height={CANVAS_SIZE}
          className="snake-canvas"
        />

        {gameOver && (
          <div className="overlay game-over-overlay">
            <h2>GAME OVER</h2>
            <p>Score: {score}</p>
            <button className="restart-button" onClick={resetGame}>
              RESTART
            </button>
          </div>
        )}

        {showAchievement && (
          <div className="achievement-banner">
            <div className="achievement-icon">🏆</div>
            <div className="achievement-text">
              <h3>Achievement Unlocked!</h3>
              <p>{currentAchievementName}</p>
            </div>
          </div>
        )}
      </div>

      <div className="game-controls">
        <p>Use <span>ARROWS</span> or <span>WASD</span> to Move</p>
      </div>
    </div>
  );
};

export default SnakeGame;
