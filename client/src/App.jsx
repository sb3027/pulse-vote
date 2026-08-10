import { useState, useEffect } from 'react';
import { io } from 'socket.io-client';
import { Share2, Check, BarChart3, RefreshCw } from 'lucide-react';

const SOCKET_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:4000';
const socket = io(SOCKET_URL);

export default function App() {
  const [poll, setPoll] = useState(null);
  const [hasVoted, setHasVoted] = useState(false);
  const [newQuestion, setNewQuestion] = useState('');
  const [newOptions, setNewOptions] = useState(['', '']);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    socket.on('poll_data', (data) => {
      setPoll(data);
    });

    return () => socket.off('poll_data');
  }, []);

  // Persist vote state using LocalStorage so users can't vote twice on refresh
  useEffect(() => {
    if (poll) {
      const votedPollId = localStorage.getItem('voted_poll_id');
      if (votedPollId === poll.question) {
        setHasVoted(true);
      }
    }
  }, [poll]);

  const totalVotes = poll ? poll.options.reduce((acc, curr) => acc + curr.votes, 0) : 0;

  const handleVote = (id) => {
    if (hasVoted) return;
    socket.emit('cast_vote', id);
    setHasVoted(true);
    if (poll) {
      localStorage.setItem('voted_poll_id', poll.question);
    }
  };

  const handleCreatePoll = (e) => {
    e.preventDefault();
    const filteredOptions = newOptions.filter((o) => o.trim() !== '');
    if (!newQuestion || filteredOptions.length < 2) return;

    socket.emit('create_poll', {
      question: newQuestion,
      options: filteredOptions,
    });

    setNewQuestion('');
    setNewOptions(['', '']);
    setHasVoted(false);
    localStorage.removeItem('voted_poll_id');
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleResetDemo = () => {
    socket.emit('create_poll', {
      question: "Which tech stack do you prefer in 2026?",
      options: ["React + Node.js", "Next.js + Supabase", "Vue + Express"],
    });
    setHasVoted(false);
    localStorage.removeItem('voted_poll_id');
  };

  if (!poll) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center font-sans">
        <div className="flex items-center gap-3">
          <span className="relative flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-indigo-500"></span>
          </span>
          <span className="text-slate-400 font-medium">Connecting to PulseVote WebSocket...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6 flex flex-col items-center justify-between font-sans">
      <div className="max-w-2xl w-full space-y-8">
        
        {/* Top Navigation Header */}
        <nav className="w-full flex justify-between items-center pb-4 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-indigo-600/20 border border-indigo-500/30 rounded-xl text-indigo-400">
              <BarChart3 className="w-5 h-5" />
            </div>
            <span className="font-bold text-xl text-white tracking-wide">
              PulseVote<span className="text-indigo-400">.io</span>
            </span>
          </div>

          <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-full">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <span className="text-xs text-slate-400 font-mono">Live Sync</span>
          </div>
        </nav>

        {/* Title Tagline */}
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-extrabold text-white tracking-tight">Real-Time Community Polls</h1>
          <p className="text-slate-400 text-sm">Instant, anonymous voting built with WebSockets</p>
        </div>

        {/* Main Active Poll Card */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <h2 className="text-xl font-bold text-white leading-snug">{poll.question}</h2>
            
            <div className="flex items-center gap-2">
              <span className="bg-indigo-500/10 text-indigo-400 text-xs px-3 py-1.5 rounded-lg border border-indigo-500/20 font-semibold whitespace-nowrap">
                {totalVotes} {totalVotes === 1 ? 'vote' : 'votes'}
              </span>

              <button
                onClick={handleCopyLink}
                className="flex items-center gap-1.5 text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-1.5 rounded-lg border border-slate-700 transition"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Share2 className="w-3.5 h-3.5 text-indigo-400" />}
                <span>{copied ? 'Copied!' : 'Share'}</span>
              </button>
            </div>
          </div>

          {/* Voting Options & Animated Result Bars */}
          <div className="space-y-3">
            {poll.options.map((opt) => {
              const percentage = totalVotes > 0 ? Math.round((opt.votes / totalVotes) * 100) : 0;

              return (
                <button
                  key={opt.id}
                  onClick={() => handleVote(opt.id)}
                  disabled={hasVoted}
                  className={`w-full relative overflow-hidden rounded-xl p-4 text-left border transition-all ${
                    hasVoted
                      ? 'border-slate-800 bg-slate-950/80 cursor-default'
                      : 'border-slate-800 bg-slate-800/40 hover:border-indigo-500/50 hover:bg-slate-800/80 cursor-pointer'
                  }`}
                >
                  {/* Dynamic Fill Bar */}
                  <div
                    className="absolute top-0 left-0 bottom-0 bg-indigo-600/25 transition-all duration-700 ease-out"
                    style={{ width: `${percentage}%` }}
                  />

                  <div className="relative flex justify-between items-center z-10">
                    <span className="font-medium text-slate-200">{opt.text}</span>
                    <span className="font-bold text-indigo-400 text-sm">{percentage}% ({opt.votes})</span>
                  </div>
                </button>
              );
            })}
          </div>

          {hasVoted && (
            <div className="p-3 bg-emerald-950/30 border border-emerald-800/40 rounded-xl text-center">
              <p className="text-xs text-emerald-400 font-medium">✓ Your vote has been broadcasted in real time!</p>
            </div>
          )}
        </div>

        {/* Create New Poll Section */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
          <h3 className="text-md font-bold text-slate-200">Create a New Live Poll</h3>
          
          <form onSubmit={handleCreatePoll} className="space-y-3">
            <input
              type="text"
              placeholder="What is your question?"
              value={newQuestion}
              onChange={(e) => setNewQuestion(e.target.value)}
              className="w-full p-3 bg-slate-950 border border-slate-800 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 text-sm"
            />
            
            {newOptions.map((opt, idx) => (
              <input
                key={idx}
                type="text"
                placeholder={`Option ${idx + 1}`}
                value={opt}
                onChange={(e) => {
                  const updated = [...newOptions];
                  updated[idx] = e.target.value;
                  setNewOptions(updated);
                }}
                className="w-full p-2.5 bg-slate-950 border border-slate-800 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 text-sm"
              />
            ))}

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => setNewOptions([...newOptions, ''])}
                className="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-2 rounded-lg font-medium transition"
              >
                + Add Option
              </button>

              <button
                type="submit"
                className="flex-1 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold py-2 rounded-lg transition"
              >
                Broadcast Poll
              </button>
            </div>
          </form>
        </div>

      </div>

      {/* Footer & Demo Reset */}
      <footer className="mt-12 text-center text-xs text-slate-500 space-y-2">
        <p>Built with React, Express, Socket.io & Tailwind CSS</p>
        <button
          onClick={handleResetDemo}
          className="inline-flex items-center gap-1 text-slate-600 hover:text-indigo-400 transition underline cursor-pointer"
        >
          <RefreshCw className="w-3 h-3" />
          <span>Reset to Default Demo State</span>
        </button>
      </footer>
    </div>
  );
}