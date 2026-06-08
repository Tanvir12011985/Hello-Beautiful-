import { useState, useEffect, useRef, FormEvent } from 'react';
import { listenToChats, sendChatMessage } from '../firebase/services';
import { ChatMessage } from '../types';
import { MessageSquare, X, Send, Heart } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function ChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [chats, setChats] = useState<ChatMessage[]>([]);
  const [inputMsg, setInputMsg] = useState('');
  
  // Local visitor profile
  const [visitorName, setVisitorName] = useState(() => {
    return localStorage.getItem('hello_beautiful_chat_name') || '';
  });
  const [isSettingName, setIsSettingName] = useState(!visitorName);

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    
    // Realtime Firestore listeners
    const unsubscribe = listenToChats((updated) => {
      setChats(updated);
    });

    return () => unsubscribe();
  }, [isOpen]);

  // Auto-scroll chats thread to bottom on message updates
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [chats]);

  const handleSendMessage = async (e: FormEvent) => {
    e.preventDefault();
    if (!inputMsg.trim() || !visitorName.trim()) return;

    try {
      await sendChatMessage({
        userName: visitorName.trim(),
        message: inputMsg.trim(),
        isAdmin: false
      });
      setInputMsg('');
    } catch (err) {
      console.error("Chat sync failed:", err);
    }
  };

  const saveVisitorName = (e: FormEvent) => {
    e.preventDefault();
    if (visitorName.trim()) {
      localStorage.setItem('hello_beautiful_chat_name', visitorName.trim());
      setIsSettingName(false);
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 font-sans text-xs">
      
      {/* Floating Toggle Bubble */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-12 h-12 bg-black hover:bg-[#C8A97E] text-white rounded-none flex items-center justify-center shadow-none transition-all duration-300 hover:scale-105 active:scale-95 cursor-pointer"
      >
        {isOpen ? <X className="w-5 h-5" /> : <MessageSquare className="w-5 h-5" />}
      </button>

      {/* Expanded Live Chat Panel */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 35, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 35, scale: 0.98 }}
            className="absolute bottom-14 right-0 w-80 bg-[#FDFBF9] border border-[#F0EBE3] rounded-none shadow-xl overflow-hidden flex flex-col h-[380px]"
          >
            {/* Header */}
            <div className="p-4 bg-black text-white flex items-center gap-2 rounded-none">
              <Heart className="w-4 h-4 text-[#C8A97E] fill-[#C8A97E]" />
              <div>
                <h4 className="font-serif italic text-xs font-light">Customer Care Lounge</h4>
                <p className="text-[8px] text-[#C8A97E] tracking-widest uppercase font-bold">Consultant Online</p>
              </div>
            </div>

            {/* Body */}
            {isSettingName ? (
              /* Get visitor name setup first */
              <form onSubmit={saveVisitorName} className="flex-1 p-5 flex flex-col justify-center items-center gap-4 text-center">
                <p className="font-serif italic text-gray-700 leading-snug font-light text-sm">Let us know your name before beginning live support!</p>
                <input
                  type="text"
                  required
                  placeholder="Your Name (e.g., Sarah)"
                  value={visitorName}
                  onChange={(e) => setVisitorName(e.target.value)}
                  className="w-full px-4 py-2 border border-[#E5E5E5] bg-white rounded-none focus:outline-hidden text-center text-xs"
                />
                <button
                  type="submit"
                  className="w-full py-2.5 bg-black hover:bg-[#C8A97E] text-white rounded-none font-bold uppercase tracking-widest text-[10px] transition-all"
                >
                  Start Live Chat
                </button>
              </form>
            ) : (
              /* Active Chat dialogs threading */
              <>
                <div ref={scrollRef} className="flex-1 p-4 overflow-y-auto space-y-3 bg-[#FAF8F5] no-scrollbar">
                  {chats.length === 0 ? (
                    <div className="text-center text-gray-400 py-10 font-light">
                      <p className="italic">Type a greeting to consult with our dermatologist team.</p>
                    </div>
                  ) : (
                    chats.map((c, i) => {
                      const isMe = c.userName === visitorName;
                      return (
                        <div
                          key={i}
                          className={`max-w-[80%] p-2.5 flex flex-col rounded-none ${
                            isMe
                              ? 'ml-auto bg-black text-white'
                              : 'bg-white border border-[#E5E5E5] text-gray-800'
                          }`}
                        >
                          <span className="text-[8px] font-bold uppercase tracking-wider opacity-75">{c.userName}</span>
                          <p className="mt-0.5 leading-relaxed font-light">{c.message}</p>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Input action Bar */}
                <form onSubmit={handleSendMessage} className="p-3 border-t border-[#F0EBE3] flex gap-1.5 bg-[#FDFBF9]">
                  <input
                    type="text"
                    required
                    value={inputMsg}
                    onChange={(e) => setInputMsg(e.target.value)}
                    placeholder={`Message as ${visitorName}...`}
                    className="flex-1 px-3.5 py-2.5 text-xs bg-white border border-[#E5E5E5] rounded-none focus:outline-hidden focus:border-black font-sans"
                  />
                  <button
                    type="submit"
                    className="p-2.5 bg-black hover:bg-[#C8A97E] text-white rounded-none flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </form>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
