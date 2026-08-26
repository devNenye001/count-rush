import React, { useState, useEffect, useRef, useCallback } from 'react';
import './App.css';

// Sound controller hooks/utilities to prevent duplicate sound layers
const useSoundController = () => {
  const [muted, setMuted] = useState(() => {
    return localStorage.getItem('count_rush_muted') === 'true';
  });
  const [activeMusic, setActiveMusic] = useState(null);
  const musicRef = useRef(null);

  const playSound = useCallback((name) => {
    if (muted) return;
    const files = {
      click: '/button-click-sound.mp3',
      loseHeart: '/lose-heart.mp3',
      boom: '/boom-effect sound.mp3',
      gameOver: '/game-over-sound.mp3',
    };
    const src = files[name];
    if (src) {
      const audio = new Audio(src);
      audio.volume = 0.5;
      audio.play().catch(() => {});
    }
  }, [muted]);

  const playMusic = useCallback((type) => {
    if (musicRef.current) {
      musicRef.current.pause();
      musicRef.current = null;
    }

    const files = {
      home: '/home-page-music.mp3',
      game: '/game-music.mp3',
    };
    const src = files[type];
    if (src) {
      const audio = new Audio(src);
      audio.loop = true;
      audio.volume = 0.35;
      musicRef.current = audio;
      setActiveMusic(type);
      if (!muted) {
        audio.play().catch(() => {});
      }
    }
  }, [muted]);

  const stopMusic = useCallback(() => {
    if (musicRef.current) {
      musicRef.current.pause();
      musicRef.current = null;
    }
    setActiveMusic(null);
  }, []);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      localStorage.setItem('count_rush_muted', String(next));
      if (next) {
        if (musicRef.current) musicRef.current.pause();
      } else {
        if (musicRef.current) {
          musicRef.current.play().catch(() => {});
        } else if (activeMusic) {
          const files = {
            home: '/home-page-music.mp3',
            game: '/game-music.mp3',
          };
          const src = files[activeMusic];
          if (src) {
            const audio = new Audio(src);
            audio.loop = true;
            audio.volume = 0.35;
            musicRef.current = audio;
            audio.play().catch(() => {});
          }
        }
      }
      return next;
    });
  }, [activeMusic]);

  const resumeAudio = useCallback(() => {
    if (!muted && musicRef.current && musicRef.current.paused) {
      musicRef.current.play().catch(() => {});
    }
  }, [muted]);

  useEffect(() => {
    return () => {
      if (musicRef.current) {
        musicRef.current.pause();
      }
    };
  }, []);

  return { muted, playSound, playMusic, stopMusic, toggleMute, resumeAudio };
};

// Shuffles values
const shuffleArray = (arr) => {
  const newArr = [...arr];
  for (let i = newArr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newArr[i], newArr[j]] = [newArr[j], newArr[i]];
  }
  return newArr;
};

// World selector helper based on target - supporting 7 worlds total now
const getWorld = (targetNum) => {
  const index = Math.floor((targetNum - 1) / 10) % 7;
  const worlds = ['clement', 'earth', 'clay', 'jungle', 'cactus', 'book', 'pumpkin'];
  return worlds[index];
};

// Block image resolver based on type, world, and state (using bomb.jpg now)
const getBlockImage = (type, world, isExploded) => {
  if (type === 'fire') return '/fire-block.svg';
  if (type === 'bomb') return isExploded ? '/boom-effect.png' : '/bomb.jpg';
  
  if (world === 'clement') return '/clement-block.svg';
  if (world === 'earth') return '/earth-block.svg';
  if (world === 'clay') return '/clay-block.svg';
  if (world === 'jungle') return '/jungle-block.jpg';
  if (world === 'cactus') return '/cactus-block.jpg';
  if (world === 'book') return '/book-block.jpg';
  return '/pumpkin-block.jpg';
};

export default function App() {
  const { muted, playSound, playMusic, stopMusic, toggleMute, resumeAudio } = useSoundController();

  const [gameState, setGameState] = useState('INTRO'); // INTRO | HOME | HOW_TO_PLAY | LOADING | GAME | GAME_OVER
  const [coins, setCoins] = useState(() => {
    const val = localStorage.getItem('count_rush_coins');
    return val ? parseInt(val, 10) : 0;
  });
  const [highScore, setHighScore] = useState(() => {
    const val = localStorage.getItem('count_rush_high_score');
    return val ? parseInt(val, 10) : 0;
  });
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [target, setTarget] = useState(1);
  const [hearts, setHearts] = useState(3);
  const [blocks, setBlocks] = useState([]);
  const [showContinueModal, setShowContinueModal] = useState(false);
  const [continueCost] = useState(50);

  // Floating background blocks for intro/menu (made very faint and fewer, so they don't cover text)
  const [decorBlocks, setDecorBlocks] = useState([]);

  // Increased falling block velocity base progression multiplier (per user instructions)
  const speedMultiplier = 1.0 + Math.floor((target - 1) / 10) * 0.45 + ((target - 1) % 10) * 0.05;

  // Persist coins & highscore
  useEffect(() => {
    localStorage.setItem('count_rush_coins', String(coins));
  }, [coins]);

  useEffect(() => {
    localStorage.setItem('count_rush_high_score', String(highScore));
  }, [highScore]);

  // Generate a small, faint set of background blocks (6 blocks) to prevent layout clutter
  useEffect(() => {
    const types = [
      'clement-block.svg',
      'earth-block.svg',
      'clay-block.svg',
      'jungle-block.jpg',
      'cactus-block.jpg',
      'book-block.jpg',
      'pumpkin-block.jpg',
      'fire-block.svg'
    ];
    const list = Array.from({ length: 6 }).map((_, idx) => {
      const isLeft = idx % 2 === 0;
      const leftVal = isLeft ? 5 + Math.random() * 15 : 75 + Math.random() * 15;
      return {
        id: idx,
        img: `/${types[idx % types.length]}`,
        left: `${leftVal}%`,
        top: `${10 + (idx * 15) + Math.random() * 5}%`,
        delay: `${Math.random() * -10}s`,
        duration: `${18 + Math.random() * 12}s`,
      };
    });
    setDecorBlocks(list);
  }, []);

  // Intro Screen timeout or skip
  useEffect(() => {
    if (gameState === 'INTRO') {
      const timer = setTimeout(() => {
        setGameState('HOME');
        playMusic('home');
      }, 3500);
      return () => clearTimeout(timer);
    }
  }, [gameState, playMusic]);

  // Loading screen animation
  useEffect(() => {
    if (gameState === 'LOADING') {
      // Play game music directly when loading starts
      playMusic('game');
      const timer = setTimeout(() => {
        // Reset gameplay values
        setHearts(3);
        setScore(0);
        setCombo(0);
        setTarget(1);
        setShowContinueModal(false);
        setBlocks(generateBlocks(1));
        setGameState('GAME');
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [gameState, playMusic]);

  // Generate initial blocks distributed cleanly across 4 columns (lanes) with no overlap
  const generateBlocks = (targetNum) => {
    const newBlocks = [];
    
    // Distribute 8 normal, 2 fire, 1 bomb = 11 blocks total
    // We will place them in lanes 0, 1, 2, 3
    // Lane 0: 3 blocks (normal-1, normal-2, fire-0)
    // Lane 1: 3 blocks (normal-3, normal-4, fire-1)
    // Lane 2: 3 blocks (normal-5, normal-6, bomb)
    // Lane 3: 2 blocks (normal-7, normal-8)

    // Values setup
    const normalValues = [targetNum];
    const availableNumbers = Array.from({ length: 25 }).map((_, i) => targetNum + 1 + i);
    const shuffledAvail = shuffleArray(availableNumbers);
    for (let i = 0; i < 7; i++) {
      normalValues.push(shuffledAvail[i]);
    }

    const fireValues = [targetNum, targetNum + 1];

    // Spawning pattern for lanes: list of definitions
    const layout = [
      // Column 0
      { col: 0, y: 10, type: 'normal', val: normalValues[0] },
      { col: 0, y: 45, type: 'normal', val: normalValues[1] },
      { col: 0, y: 80, type: 'fire', val: fireValues[0], id: 'fire-0' },
      
      // Column 1
      { col: 1, y: 15, type: 'normal', val: normalValues[2] },
      { col: 1, y: 50, type: 'normal', val: normalValues[3] },
      { col: 1, y: 85, type: 'fire', val: fireValues[1], id: 'fire-1' },

      // Column 2
      { col: 2, y: 10, type: 'normal', val: normalValues[4] },
      { col: 2, y: 45, type: 'normal', val: normalValues[5] },
      { col: 2, y: 80, type: 'bomb', val: null, id: 'bomb-1' },

      // Column 3
      { col: 3, y: 25, type: 'normal', val: normalValues[6] },
      { col: 3, y: 65, type: 'normal', val: normalValues[7] },
    ];

    layout.forEach((item, index) => {
      const x = 8 + item.col * 24; // 8%, 32%, 56%, 80%
      const speedY = 0.08; // uniform velocity prevents vertical catching up/overlap
      newBlocks.push({
        id: item.id || `normal-${item.val}`,
        type: item.type,
        value: item.val,
        x,
        y: item.y,
        vx: 0, // falls straight down
        vy: speedY,
        isExploded: false,
      });
    });

    return newBlocks;
  };

  // Find a lane with the maximum vertical gap at the top to place the resetting block
  const getResetPosition = (blockId, currentBlocks) => {
    // 1. Calculate the minimum y (highest block) in each of the 4 columns
    const colHeights = [100, 100, 100, 100];
    
    currentBlocks.forEach((b) => {
      if (b.id !== blockId) {
        const col = Math.round((b.x - 8) / 24);
        if (col >= 0 && col <= 3) {
          if (b.y < colHeights[col]) {
            colHeights[col] = b.y;
          }
        }
      }
    });

    // 2. Pick the column with the maximum space at the top (largest minY)
    let bestCol = 0;
    let maxSpace = colHeights[0];

    for (let c = 1; c < 4; c++) {
      if (colHeights[c] > maxSpace) {
        maxSpace = colHeights[c];
        bestCol = c;
      }
    }

    // 3. Safe offset coords
    const x = 8 + bestCol * 24;
    // Place at least 30% above the highest block, or -15% off-screen
    const y = Math.min(-15, maxSpace - 30);

    return { x, y };
  };

  // Guarantee that the target number is always active on one falling block
  const ensureTargetExists = (currentBlocks, nextTarget) => {
    const hasTarget = currentBlocks.some(b => b.type === 'normal' && b.value === nextTarget);
    if (!hasTarget) {
      const normalBlocks = currentBlocks.filter(b => b.type === 'normal');
      if (normalBlocks.length > 0) {
        // Pick the block furthest up (smallest y) to give maximum reaction time
        const sorted = [...normalBlocks].sort((a, b) => a.y - b.y);
        sorted[0].value = nextTarget;
      }
    }
  };

  // Game Loop physics tick (falling straight down)
  useEffect(() => {
    if (gameState !== 'GAME' || showContinueModal) return;

    let animationFrameId;

    const updatePhysics = () => {
      setBlocks((prevBlocks) => {
        return prevBlocks.map((block) => {
          if (block.isExploded) return block; // exploded bomb blocks stay frozen during boom effect

          let nextY = block.y + block.vy * speedMultiplier;

          // If block passes bottom, wrap back to the top
          if (nextY >= 102) {
            const { x, y } = getResetPosition(block.id, prevBlocks);
            
            let nextVal = block.value;
            if (block.type === 'normal') {
              if (block.value !== target) {
                // Generate a random distractor higher than target
                nextVal = target + 1 + Math.floor(Math.random() * 25);
              }
            } else if (block.type === 'fire') {
              // Mock target values dynamically
              const isFirstFire = block.id.includes('-0');
              nextVal = isFirstFire ? target : target + 1;
            }

            return {
              ...block,
              x,
              y,
              value: nextVal
            };
          }

          return {
            ...block,
            y: nextY,
          };
        });
      });

      animationFrameId = requestAnimationFrame(updatePhysics);
    };

    animationFrameId = requestAnimationFrame(updatePhysics);
    return () => cancelAnimationFrame(animationFrameId);
  }, [gameState, showContinueModal, speedMultiplier, target]);

  // Make sure target exists whenever target updates
  useEffect(() => {
    if (gameState === 'GAME' && blocks.length > 0) {
      setBlocks(prev => {
        const next = [...prev];
        ensureTargetExists(next, target);
        return next;
      });
    }
  }, [target, gameState]);

  // Damage helper
  const takeDamage = () => {
    const nextHearts = hearts - 1;
    setHearts(nextHearts);
    setCombo(0);

    if (nextHearts <= 0) {
      setShowContinueModal(true);
    }
  };

  // Handle tap block action
  const handleBlockClick = (block) => {
    resumeAudio();

    if (showContinueModal) return;

    // 1. Bomb block clicked (using bomb.jpg)
    if (block.type === 'bomb') {
      if (block.isExploded) return;
      
      playSound('boom');
      takeDamage();

      // Show boom effect, freeze, then respawn at top
      setBlocks((prev) =>
        prev.map((b) => (b.id === block.id ? { ...b, isExploded: true } : b))
      );

      setTimeout(() => {
        setBlocks((prev) => {
          const { x, y } = getResetPosition(block.id, prev);
          return prev.map((b) => {
            if (b.id === block.id) {
              return {
                ...b,
                isExploded: false,
                x,
                y,
              };
            }
            return b;
          });
        });
      }, 600);
      return;
    }

    // 2. Fire block fake clicked
    if (block.type === 'fire') {
      playSound('loseHeart');
      takeDamage();

      // Reset to top
      setBlocks((prev) => {
        const { x, y } = getResetPosition(block.id, prev);
        return prev.map((b) => {
          if (b.id === block.id) {
            const isFirstFire = b.id.includes('-0');
            return {
              ...b,
              x,
              y,
              value: isFirstFire ? target : target + 1
            };
          }
          return b;
        });
      });
      return;
    }

    // 3. Normal block clicked
    if (block.type === 'normal') {
      if (block.value === target) {
        playSound('click');
        const nextTarget = target + 1;
        setTarget(nextTarget);

        const newCombo = combo + 1;
        setCombo(newCombo);

        // Add coins: 1 coin base + bonus for combo milestones
        let addedCoins = 1;
        if (newCombo >= 10) addedCoins += 2;
        else if (newCombo >= 5) addedCoins += 1;
        setCoins((c) => c + addedCoins);

        // Score based on combo
        const addedScore = 10 * newCombo;
        const newScore = score + addedScore;
        setScore(newScore);

        if (newScore > highScore) {
          setHighScore(newScore);
        }

        // Reset tapped block immediately to top as a high distractor
        setBlocks((prev) => {
          const { x, y } = getResetPosition(block.id, prev);
          const next = prev.map((b) => {
            if (b.id === block.id) {
              return {
                ...b,
                value: nextTarget + 1 + Math.floor(Math.random() * 25),
                x,
                y,
              };
            }
            if (b.type === 'fire') {
              // Update fire trap numbers mockingly
              const isFirstFire = b.id.includes('-0');
              return {
                ...b,
                value: isFirstFire ? nextTarget : nextTarget + 1,
              };
            }
            return b;
          });
          
          return next;
        });
      } else {
        // Clicked a wrong normal number
        playSound('loseHeart');
        takeDamage();
      }
    }
  };

  // Continue revive option
  const handleContinueBuy = () => {
    if (coins >= continueCost) {
      setCoins((c) => c - continueCost);
      setHearts(3);
      setShowContinueModal(false);
      playSound('click');
    }
  };

  // Skip continue, trigger Game Over
  const handleGameOverTrigger = () => {
    setShowContinueModal(false);
    stopMusic();
    playSound('gameOver');
    setGameState('GAME_OVER');
  };

  const handleStartButton = () => {
    playSound('click');
    setGameState('HOW_TO_PLAY');
  };

  const handleGotItButton = () => {
    playSound('click');
    setGameState('LOADING');
  };

  const handleTryAgain = () => {
    playSound('click');
    setGameState('LOADING');
  };

  const currentWorld = getWorld(target);

  return (
    <div className="app-container" onClick={resumeAudio}>
      {/* Background world theme blending layer */}
      {gameState === 'GAME' && <div className={`world-bg theme-${currentWorld}`} />}

      {/* Sound Mute Button - Absolutely positioned for Home, Instructions, and Game Over screen */}
      {gameState !== 'INTRO' && gameState !== 'GAME' && (
        <button
          className={`sound-toggle-btn ${muted ? 'muted' : ''}`}
          onClick={(e) => {
            e.stopPropagation();
            toggleMute();
          }}
          title={muted ? 'Unmute' : 'Mute'}
        >
          <img src="/speaker.png" className="sound-toggle-img" alt="sound toggle" />
        </button>
      )}

      {/* INTRO SCREEN */}
      {gameState === 'INTRO' && (
        <div className="intro-screen" onClick={() => { setGameState('HOME'); playMusic('home'); }}>
          <img src="/burger-games-studios-intro.svg" alt="Burger Games Studios Intro" className="intro-logo" />
        </div>
      )}

      {/* HOME PAGE SCREEN */}
      {gameState === 'HOME' && (
        <div className="home-screen">
          <div className="floating-bg">
            {decorBlocks.map((block) => (
              <img
                key={block.id}
                src={block.img}
                alt="minecraft block decor"
                className="floating-block"
                style={{
                  left: block.left,
                  top: block.top,
                  animationDelay: block.delay,
                  animationDuration: block.duration,
                }}
              />
            ))}
          </div>

          <div className="screen-content">
            <img src="/burger-games-logo.svg" alt="Burger Games Logo" className="home-logo-small" />

            <h1 className="game-title">Count Rush</h1>
            <p className="game-subtitle">How far can you count?</p>

            <button className="btn-primary" onClick={handleStartButton}>
              Tap to Start
            </button>
          </div>
        </div>
      )}

      {/* HOW TO PLAY SCREEN */}
      {gameState === 'HOW_TO_PLAY' && (
        <div className="how-to-play-screen">
          <div className="floating-bg">
            {decorBlocks.map((block) => (
              <img
                key={block.id}
                src={block.img}
                alt="decor"
                className="floating-block"
                style={{
                  left: block.left,
                  top: block.top,
                  animationDelay: block.delay,
                  animationDuration: block.duration,
                }}
              />
            ))}
          </div>

          <div className="screen-content">
            <h2 className="how-to-play-title">How To Play</h2>

            <div className="instructions-container">
              <div className="instruction-item">
                <img src="/tap.png" alt="tap instruction icon" className="instruction-icon-img" />
                <div className="instruction-text">
                  Tap the numbers in ascending order.
                  <div style={{ opacity: 0.8, fontSize: '18px', marginTop: '4px' }}>1 → 2 → 3 → 4 → 5 → 6 → 7 → 8...</div>
                </div>
              </div>
              <div className="instruction-item">
                <img src="/wrong.png" alt="wrong instruction icon" className="instruction-icon-img" />
                <div className="instruction-text">
                  Tap the wrong number and you lose a life.
                </div>
              </div>
              <div className="instruction-item">
                <img src="/fire.png" alt="combo fire instruction icon" className="instruction-icon-img" />
                <div className="instruction-text">
                  Keep your combo going and beat your high score.
                </div>
              </div>
              <div className="instruction-item">
                <img src="/thunder.png" alt="speed thunder instruction icon" className="instruction-icon-img" />
                <div className="instruction-text">
                  Keep counting and keep tapping.
                </div>
              </div>
            </div>

            <p style={{ fontSize: '20px', marginBottom: '30px', color: '#000000' }}>
              How far can you count?
            </p>

            <button className="btn-primary" onClick={handleGotItButton}>
              Got It!
            </button>
          </div>
        </div>
      )}

      {/* LOADING SCREEN */}
      {gameState === 'LOADING' && (
        <div className="loading-screen">
          <div className="loading-text">Loading Game...</div>
          <div className="loading-container">
            <div className="loading-bar"></div>
          </div>
        </div>
      )}

      {/* CORE GAMEPLAY SCREEN */}
      {gameState === 'GAME' && (
        <div className="game-screen">
          {/* Top Info Bar */}
          <div className="status-bar">
            {/* Lives / Hearts */}
            <div className="hearts-container">
              {Array.from({ length: 3 }).map((_, i) => (
                <img
                  key={i}
                  src={i < hearts ? '/heart-red.png' : '/heart-grey.png'}
                  alt={i < hearts ? 'red heart' : 'grey heart'}
                  className={`heart-icon ${i >= hearts ? 'lost' : ''}`}
                />
              ))}
            </div>

            {/* Score & Combo Center HUD */}
            <div className="game-hud-center">
              <span>Score: {score}</span>
              {combo > 1 && (
                <span className="combo-text">🔥 x{combo}</span>
              )}
            </div>

            {/* Inline Sound Toggle & Coins to avoid overlap */}
            <div className="game-hud-right">
              <button
                className={`sound-toggle-btn inline-toggle ${muted ? 'muted' : ''}`}
                onClick={(e) => {
                  e.stopPropagation();
                  toggleMute();
                }}
                title={muted ? 'Unmute' : 'Mute'}
              >
                <img src="/speaker.png" className="sound-toggle-img" alt="sound toggle" />
              </button>
              <div className="hud-coin-container">
                <img src="/coin.png" alt="coin" className="hud-coin-icon" />
                <span>{coins}</span>
              </div>
            </div>
          </div>

          {/* Gameplay Field Container */}
          <div className="play-field">
            {blocks.map((block) => (
              <div
                key={block.id}
                className={`game-block ${block.type === 'bomb' ? 'bomb-block' : ''} ${
                  block.isExploded ? 'boom-effect' : ''
                }`}
                style={{
                  left: `${block.x}%`,
                  top: `${block.y}%`,
                  backgroundImage: `url(${getBlockImage(
                    block.type,
                    currentWorld,
                    block.isExploded
                  )})`,
                }}
                onClick={() => handleBlockClick(block)}
              >
                {/* Numbers only display on normal & fire blocks */}
                {block.type !== 'bomb' && <span className="block-number">{block.value}</span>}
              </div>
            ))}
          </div>

          {/* Continue Modal */}
          {showContinueModal && (
            <div className="modal-overlay">
              <div className="continue-modal" onClick={(e) => e.stopPropagation()}>
                <h3 className="continue-title">Continue Playing?</h3>
                <div className="continue-cost">
                  <img src="/coin.png" alt="coin" className="hud-coin-icon" />
                  <span>{continueCost} Coins</span>
                </div>
                <div className="continue-buttons">
                  <button
                    className="btn-primary"
                    disabled={coins < continueCost}
                    onClick={handleContinueBuy}
                    style={{ opacity: coins < continueCost ? 0.5 : 1, cursor: coins < continueCost ? 'not-allowed' : 'pointer' }}
                  >
                    Buy Revive
                  </button>
                  <button className="btn-secondary" onClick={handleGameOverTrigger}>
                    No, Game Over
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* GAME OVER SCREEN */}
      {gameState === 'GAME_OVER' && (
        <div className="game-over-screen">
          <div className="floating-bg">
            {decorBlocks.map((block) => (
              <img
                key={block.id}
                src={block.img}
                alt="decor"
                className="floating-block"
                style={{
                  left: block.left,
                  top: block.top,
                  animationDelay: block.delay,
                  animationDuration: block.duration,
                }}
              />
            ))}
          </div>

          <div className="screen-content">
            <h2 className="game-over-title">Game Over</h2>

            <div className="game-over-stats">
              <div className="stat-item" style={{ gap: '12px' }}>
                <img src="/coin.png" alt="coin" className="hud-coin-icon" style={{ width: '48px', height: '48px' }} />
                <span style={{ fontSize: '42px', color: '#000000' }}>{coins}</span>
              </div>
            </div>

            <button className="btn-primary" onClick={handleTryAgain}>
              Try Again
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
