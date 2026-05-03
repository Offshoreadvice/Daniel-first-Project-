/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { Bluetooth, BluetoothConnected, BluetoothOff, Gamepad2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function App() {
  const [gamepads, setGamepads] = useState<Gamepad[]>([]);
  const [showStatus, setShowStatus] = useState(false);
  const [isButtonVisible, setIsButtonVisible] = useState(true);

  useEffect(() => {
    let timeoutId: number;

    const resetTimer = () => {
      setIsButtonVisible(true);
      window.clearTimeout(timeoutId);
      timeoutId = window.setTimeout(() => {
        setIsButtonVisible(false);
        setShowStatus(false);
      }, 10000);
    };

    const attachToFrame = () => {
      const frame = document.getElementById('emulator-frame') as HTMLIFrameElement;
      if (frame && frame.contentDocument) {
        frame.contentDocument.addEventListener("mousemove", resetTimer);
        frame.contentDocument.addEventListener("mousedown", resetTimer);
        frame.contentDocument.addEventListener("touchstart", resetTimer);
        frame.contentDocument.addEventListener("keydown", resetTimer);
      }
    };

    window.addEventListener("mousemove", resetTimer);
    window.addEventListener("mousedown", resetTimer);
    window.addEventListener("touchstart", resetTimer);
    window.addEventListener("keydown", resetTimer);

    // Initial timer
    resetTimer();

    // Attach to iframe after load
    const frame = document.getElementById('emulator-frame');
    frame?.addEventListener('load', attachToFrame);
    attachToFrame(); // Try immediate too

    const handleConnected = () => {
      resetTimer();
      const gapiValue = navigator.getGamepads();
      const currentGamepads = Array.from(gapiValue).filter((gp): gp is Gamepad => gp !== null);
      setGamepads(currentGamepads);
    };

    window.addEventListener("gamepadconnected", handleConnected);
    window.addEventListener("gamepaddisconnected", handleConnected);

    // Initial check
    const interval = setInterval(() => {
      const gapiValue = navigator.getGamepads();
      const currentGamepads = Array.from(gapiValue).filter((gp): gp is Gamepad => gp !== null);
      if (currentGamepads.length !== gamepads.length) {
        setGamepads(currentGamepads);
      }
    }, 1000);

    return () => {
      window.removeEventListener("gamepadconnected", handleConnected);
      window.removeEventListener("gamepaddisconnected", handleConnected);
      window.removeEventListener("mousemove", resetTimer);
      window.removeEventListener("mousedown", resetTimer);
      window.removeEventListener("touchstart", resetTimer);
      window.removeEventListener("keydown", resetTimer);
      
      const frame = document.getElementById('emulator-frame') as HTMLIFrameElement;
      if (frame && frame.contentDocument) {
        frame.contentDocument.removeEventListener("mousemove", resetTimer);
        frame.contentDocument.removeEventListener("mousedown", resetTimer);
        frame.contentDocument.removeEventListener("touchstart", resetTimer);
        frame.contentDocument.removeEventListener("keydown", resetTimer);
      }
      
      window.clearTimeout(timeoutId);
      clearInterval(interval);
    };
  }, [gamepads.length]);

  return (
    <div id="emulator-container" className="fixed inset-0 overflow-hidden bg-black">
      <iframe
        src="/emulator/index.html"
        id="emulator-frame"
        className="w-full h-full border-none bg-black"
        title="JS99er Emulator"
        allow="autoplay; audio; gamepad"
      />

      {/* Bluetooth Controller Status */}
      <AnimatePresence>
        {isButtonVisible && (
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            className="absolute top-4 right-4 flex flex-col items-end gap-2"
          >
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setShowStatus(!showStatus)}
              className={`p-3 rounded-full shadow-lg backdrop-blur-md border ${
                gamepads.length > 0
                  ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400'
                  : 'bg-zinc-800/50 border-zinc-700/50 text-zinc-400'
              }`}
              title={gamepads.length > 0 ? "Controller Connected" : "No Controller Detected"}
            >
              {gamepads.length > 0 ? <BluetoothConnected size={24} /> : <Bluetooth size={24} />}
            </motion.button>

            <AnimatePresence>
              {showStatus && (
                <motion.div
                  initial={{ opacity: 0, y: -10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -10, scale: 0.95 }}
                  className="bg-zinc-900/90 backdrop-blur-xl border border-zinc-800 p-4 rounded-2xl shadow-2xl min-w-[240px]"
                >
                  <div className="flex items-center gap-3 mb-4">
                    <div className={`p-2 rounded-lg ${gamepads.length > 0 ? 'bg-emerald-500/20 text-emerald-400' : 'bg-zinc-800 text-zinc-500'}`}>
                      <Gamepad2 size={20} />
                    </div>
                    <div>
                      <h3 className="font-semibold text-white text-sm">Bluetooth Controller</h3>
                      <p className="text-xs text-zinc-500">
                        {gamepads.length > 0 ? 'Device recognized' : 'Waiting for connection...'}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    {gamepads.length > 0 ? (
                      gamepads.map((gp, i) => (
                        <div key={i} className="bg-zinc-800/50 p-2 rounded-lg border border-zinc-700/30 flex items-center justify-between">
                          <span className="text-xs text-zinc-300 truncate max-w-[150px]">{gp.id}</span>
                          <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                        </div>
                      ))
                    ) : (
                      <div className="flex items-center gap-2 text-xs text-zinc-500 italic p-2">
                        <BluetoothOff size={14} />
                        <span>Press any button to connect</span>
                      </div>
                    )}
                  </div>

                  <div className="mt-4 pt-3 border-t border-zinc-800">
                    <p className="text-[10px] text-zinc-600 leading-tight">
                      Mapped to TI-99/4A Joystick 1.<br />
                      A/B: Fire, D-Pad/Stick: Movement.
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
