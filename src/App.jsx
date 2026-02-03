import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import TinderCard from 'react-tinder-card';

// --- CONFIGURATION: MOCK DATA ---
const CAT_NAMES = [
  "Luna", "Milo", "Oliver", "Leo", "Loki", "Bella", "Charlie", "Willow", "Lucy", "Simba",
  "Nala", "Lily", "Zoe", "Cleo", "Max", "Sophie", "Daisy", "Jack", "Angel", "Oreo"
];

function App() {
  // --- STATE ---
  const [cats, setCats] = useState([]);
  const [likedCats, setLikedCats] = useState([]);
  const [gameStarted, setGameStarted] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(-1);
  const [lastDirection, setLastDirection] = useState();

  const currentIndexRef = useRef(-1);
  const childRefs = useMemo(
    () => Array(cats.length).fill(0).map((i) => React.createRef()),
    [cats]
  );

  // --- DATA FETCHING ---
  const fetchCats = async () => {
    try {
      const randomSkip = Math.floor(Math.random() * 500);
      const response = await fetch(`https://cataas.com/api/cats?tags=cute&limit=15&skip=${randomSkip}`);
      const data = await response.json();
      
      const rawCats = data
        .filter(cat => cat._id || cat.id)
        .map(cat => ({
          id: (cat._id || cat.id) + Math.random().toString(16).slice(2),
          url: `https://cataas.com/cat/${cat._id || cat.id}?type=medium`, // Optimized Image
          
          // -- PERSONALITY GENERATION --
          name: CAT_NAMES[Math.floor(Math.random() * CAT_NAMES.length)],
          age: Math.floor(Math.random() * 12) + 1,
          distance: Math.floor(Math.random() * 10) + 1,
          
          // Clean up API tags
          tags: (cat.tags || []).filter(t => t !== 'cute').slice(0, 3)
        }));

      setCats(rawCats);
      const newIndex = rawCats.length - 1;
      setCurrentIndex(newIndex);
      currentIndexRef.current = newIndex;
      
    } catch (error) {
      console.error("Error fetching cats:", error);
    }
  };

  useEffect(() => {
    fetchCats();
  }, []);

  // --- SWIPE LOGIC ---
  const updateCurrentIndex = (val) => {
    setCurrentIndex(val);
    currentIndexRef.current = val;
  };

  const swiped = (direction, cat, index) => {
    setLastDirection(direction);
    updateCurrentIndex(index - 1);
    if (direction === 'right') {
        setLikedCats(prev => [...prev, cat]);
    }
  };

  const swipe = async (dir) => {
    if (currentIndexRef.current >= 0 && currentIndexRef.current < cats.length) {
      if (childRefs[currentIndexRef.current].current) {
          await childRefs[currentIndexRef.current].current.swipe(dir);
      }
    }
  };

  const handleKeyDown = useCallback((e) => {
    if (!gameStarted) return;
    if (currentIndexRef.current >= 0) {
        if (e.key === 'ArrowLeft') swipe('left');
        if (e.key === 'ArrowRight') swipe('right');
    }
  }, [cats, gameStarted]); 

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]); 

  // --- RENDER HELPERS ---
  const showStartScreen = !gameStarted;
  const showGame = gameStarted;
  const showStack = gameStarted && currentIndex >= 0;
  const showSummary = gameStarted && currentIndex < 0 && cats.length > 0;
  
  // Performance: Pre-load next 2 upcoming cards
  const catsToPreload = cats.slice(Math.max(0, currentIndex - 2), currentIndex);

  return (
    <div className="relative w-full h-full flex flex-col items-center bg-gray-900 overflow-hidden select-none font-sans text-white">
      
      {/* PERFORMANCE: THE GHOST GALLERY 
        We render upcoming cards AND all liked cards in a hidden div.
      */}
      <div className="hidden" aria-hidden="true">
         {catsToPreload.map(cat => <img key={cat.id} src={cat.url} alt="preload-stack" />)}
         {likedCats.map(cat => <img key={cat.id} src={cat.url} alt="preload-result" />)}
      </div>

      {/* Ambient Background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
         <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-purple-600 rounded-full mix-blend-multiply filter blur-[100px] opacity-40 animate-blob"></div>
         <div className="absolute top-[-10%] right-[-10%] w-96 h-96 bg-pink-600 rounded-full mix-blend-multiply filter blur-[100px] opacity-40 animate-blob animation-delay-2000"></div>
         <div className="absolute bottom-[-20%] left-[20%] w-96 h-96 bg-blue-600 rounded-full mix-blend-multiply filter blur-[100px] opacity-40 animate-blob animation-delay-4000"></div>
      </div>

      {/* 1. START SCREEN */}
      {showStartScreen && (
         <div className="absolute inset-0 z-50 flex flex-col items-center justify-center text-center p-6 animate-scale-in">
             <div className="text-7xl mb-6">😻</div>
             <h1 className="text-6xl font-black mb-4 bg-gradient-to-r from-pink-500 to-purple-500 bg-clip-text text-transparent drop-shadow-lg">Paws</h1>
             <p className="text-gray-300 mb-10 text-xl font-medium">Find your purrfect match.</p>
             <button 
               onClick={() => setGameStarted(true)}
               className="px-12 py-5 bg-white text-gray-900 rounded-full font-bold text-2xl shadow-2xl hover:scale-105 transition-transform active:scale-95 cursor-pointer border-4 border-transparent hover:border-purple-200"
             >
               Start Swiping
             </button>
         </div>
      )}

      {/* HEADER */}
      {showGame && (
         <div className="w-full flex justify-between items-center p-4 md:p-8 z-30 max-w-4xl shrink-0">
             <h1 className="text-2xl md:text-3xl font-bold tracking-wide drop-shadow-md flex items-center gap-2">
               Paws <span className="text-[10px] md:text-xs bg-gray-800 px-2 py-1 rounded text-gray-400 font-normal border border-gray-700">BETA</span>
             </h1>
             <div className="bg-gray-800/80 backdrop-blur-md px-4 py-1.5 md:px-6 md:py-2 rounded-full border border-gray-700 text-sm md:text-base font-bold shadow-lg">
                <span className="text-red-500 mr-2">♥</span> {likedCats.length} Matches
             </div>
         </div>
      )}

      {/* 2. GAME STACK */}
      {showStack && (
        <div className="flex-1 w-full max-w-[90%] md:max-w-[500px] flex justify-center items-center relative perspective-1000 z-10">
            {cats.map((cat, index) => {
            if (index < currentIndex - 1) return null;
            if (index > currentIndex) return null;

            const isTop = index === currentIndex;
            const isNext = index === currentIndex - 1;

            return (
                <TinderCard
                  ref={childRefs[index]}
                  className="absolute w-full h-[65vh] md:h-[70vh]"
                  key={cat.id}
                  onSwipe={(dir) => swiped(dir, cat, index)}
                  preventSwipe={['up', 'down']}
                  swipeRequirementType="position"
                  swipeThreshold={100}
                >
                  <div 
                      className={`
                      relative w-full h-full bg-gray-800 rounded-[32px] shadow-2xl overflow-hidden
                      transition-all duration-300 ease-out border border-gray-700
                      ${isTop ? 'scale-100 opacity-100 z-50 shadow-2xl shadow-black/80' : ''}
                      ${isNext ? 'scale-[0.96] translate-y-4 opacity-60 z-40 grayscale-[20%]' : ''}
                      `}
                  >
                      {/* Image Layer - FORCED EAGER LOADING FOR SPEED */}
                      <img 
                        src={cat.url} 
                        className="absolute inset-0 w-full h-full object-cover z-10 pointer-events-none"
                        loading="eager" 
                        alt={cat.name}
                      />
                      
                      {/* Gradient Overlay */}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent z-20"></div>
                      
                      {/* PROFILE INFO */}
                      <div className="absolute bottom-0 left-0 w-full p-8 z-30 pointer-events-none flex flex-col gap-3">
                          
                          {/* Name & Age */}
                          <div className="flex items-end gap-3">
                            <h3 className="text-4xl md:text-5xl font-extrabold drop-shadow-xl tracking-tight leading-none">{cat.name}</h3>
                            <span className="text-2xl md:text-3xl text-gray-200 font-semibold mb-1">{cat.age}</span>
                          </div>

                          {/* Distance */}
                          <p className="text-gray-300 text-sm md:text-base font-medium flex items-center gap-2">
                             📍 {cat.distance} miles away
                          </p>
                          
                          {/* Tags (Badges) */}
                          {cat.tags.length > 0 && (
                            <div className="flex flex-wrap gap-2">
                                {cat.tags.map((tag, i) => (
                                <span key={i} className="px-3 py-1 bg-white/20 backdrop-blur-md rounded-full text-xs md:text-sm font-bold uppercase tracking-wide border border-white/10 shadow-sm">
                                    {tag}
                                </span>
                                ))}
                            </div>
                          )}
                      </div>
                  </div>
                </TinderCard>
            );
            })}
        </div>
      )}

      {/* BUTTONS */}
      {showStack && (
        <div className="flex gap-8 md:gap-10 pb-6 pt-2 z-20 shrink-0">
            <button 
              onClick={() => swipe('left')} 
              className="h-16 w-16 md:h-20 md:w-20 bg-gray-800 rounded-full flex items-center justify-center border border-gray-700 text-red-500 shadow-xl hover:scale-110 hover:bg-red-500 hover:text-white transition-all text-3xl md:text-4xl"
            >
              ✕
            </button>
            <button 
              onClick={() => swipe('right')} 
              className="h-16 w-16 md:h-20 md:w-20 bg-gray-800 rounded-full flex items-center justify-center border border-gray-700 text-green-500 shadow-xl hover:scale-110 hover:bg-green-500 hover:text-white transition-all text-4xl md:text-5xl"
            >
              ♥
            </button>
        </div>
      )}

      {/* 3. SUMMARY SCREEN */}
      {showSummary && (
         <div className="z-40 w-full h-full flex flex-col items-center justify-center p-6 animate-scale-in">
             <div className="bg-gray-800/80 backdrop-blur-xl w-full max-w-md md:max-w-6xl rounded-[40px] p-6 md:p-10 shadow-2xl border border-gray-700/50 flex flex-col max-h-[85vh]">
                <div className="text-center mb-6 md:mb-10 flex-shrink-0">
                    <h2 className="text-3xl md:text-5xl font-bold mb-2">Matched!</h2>
                    <p className="text-gray-400 text-lg">You liked <span className="text-red-500 font-bold">{likedCats.length}</span> cats.</p>
                </div>
                
                <div className="flex-1 overflow-y-auto min-h-0 mb-6 md:mb-8 pr-2 custom-scrollbar">
                    <div className="grid grid-cols-3 md:grid-cols-5 gap-3 md:gap-5">
                        {likedCats.map((cat) => (
                            <div key={cat.id} className="relative aspect-square rounded-2xl overflow-hidden border border-white/10 bg-gray-700 group cursor-pointer hover:border-pink-500/50 transition-all duration-300">
                                {/* Cached URL for instant load */}
                                <img src={cat.url} className="w-full h-full object-cover md:group-hover:scale-110 transition-transform duration-500" alt={cat.name} />
                                
                                <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-2 z-20">
                                   <span className="text-white font-bold text-sm md:text-base">{cat.name}, {cat.age}</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="flex-shrink-0">
                  <button 
                    onClick={() => window.location.reload()} 
                    className="w-full py-4 md:py-6 bg-gradient-to-r from-red-500 to-pink-600 text-white rounded-2xl font-bold text-xl md:text-2xl shadow-lg hover:shadow-red-500/30 hover:scale-[1.01] active:scale-[0.98] transition-all"
                  >
                    Play Again
                  </button>
                </div>
             </div>
         </div>
      )}
    </div>
  );
}

export default App;
