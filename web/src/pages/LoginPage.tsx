import { type FormEvent, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Film, Lock, User } from 'lucide-react';
import { api, DATA_MODE } from '@/api';
import { useAppStore } from '@/stores/useAppStore';

export function LoginPage() {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [userName, setUserName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const setUser = useAppStore((s) => s.setUser);
  const syncLocalProgressToCloud = useAppStore((s) => s.syncLocalProgressToCloud);
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = (location.state as { from?: string } | null)?.from || '/profile';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!userName.trim() || !password) {
      setError('请输入用户名和密码');
      return;
    }

    if (mode === 'register' && password !== confirmPwd) {
      setError('两次输入的密码不一致');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'register') {
        const res = await api.register(userName.trim(), password, confirmPwd);
        setSuccessMsg(res.msg || '注册成功，请登录');
        setMode('login');
        setConfirmPwd('');
      } else {
        const user = await api.login(userName.trim(), password);
        setUser(user);
        await syncLocalProgressToCloud();
        navigate(redirectTo, { replace: true });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : '操作失败，请重试');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100dvh-5rem)] items-center justify-center px-4 py-10">
      <div className="glass-panel w-full max-w-md rounded-2xl p-6 sm:p-8 shadow-2xl">
        <div className="flex flex-col items-center text-center mb-6">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-500 text-white shadow-lg shadow-indigo-500/30 mb-3">
            <Film className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-bold text-white">
            {mode === 'login' ? '登录 CineStream' : '注册新账号'}
          </h1>
          <p className="mt-1 text-xs text-gray-400">
            {DATA_MODE === 'mock'
              ? '当前为演示模式，输入任意用户名密码即可体验'
              : '使用 MacCMS Cookie 会话登录，自动同步观看进度'}
          </p>
        </div>

        <div className="mb-6 grid grid-cols-2 rounded-xl bg-gray-900/80 p-1 border border-white/10">
          <button
            type="button"
            data-focusable="true"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`rounded-lg py-2 text-sm font-medium transition-colors ${
              mode === 'login' ? 'bg-indigo-500 text-white' : 'text-gray-400 hover:text-white'
            }`}
          >
            登录
          </button>
          <button
            type="button"
            data-focusable="true"
            onClick={() => {
              setMode('register');
              setError('');
            }}
            className={`rounded-lg py-2 text-sm font-medium transition-colors ${
              mode === 'register' ? 'bg-indigo-500 text-white' : 'text-gray-400 hover:text-white'
            }`}
          >
            注册
          </button>
        </div>

        {error && (
          <div className="mb-4 rounded-xl bg-rose-500/15 border border-rose-500/30 px-3.5 py-2.5 text-xs text-rose-200">
            {error}
          </div>
        )}
        {successMsg && (
          <div className="mb-4 rounded-xl bg-emerald-500/15 border border-emerald-500/30 px-3.5 py-2.5 text-xs text-emerald-200">
            {successMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-gray-300">用户名</label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                placeholder="请输入用户名"
                autoComplete="username"
                data-focusable="true"
                className="w-full rounded-xl bg-gray-900/90 border border-white/10 pl-10 pr-4 py-2.5 text-sm text-white placeholder-gray-500 focus:border-indigo-400 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-gray-300">密码</label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="请输入密码"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                data-focusable="true"
                className="w-full rounded-xl bg-gray-900/90 border border-white/10 pl-10 pr-4 py-2.5 text-sm text-white placeholder-gray-500 focus:border-indigo-400 focus:outline-none"
              />
            </div>
          </div>

          {mode === 'register' && (
            <div>
              <label className="mb-1.5 block text-xs font-medium text-gray-300">确认密码</label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  type="password"
                  value={confirmPwd}
                  onChange={(e) => setConfirmPwd(e.target.value)}
                  placeholder="再次输入密码"
                  autoComplete="new-password"
                  data-focusable="true"
                  className="w-full rounded-xl bg-gray-900/90 border border-white/10 pl-10 pr-4 py-2.5 text-sm text-white placeholder-gray-500 focus:border-indigo-400 focus:outline-none"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            data-focusable="true"
            className="w-full rounded-xl bg-indigo-500 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/30 hover:bg-indigo-400 disabled:opacity-50 transition-colors"
          >
            {loading ? '处理中...' : mode === 'login' ? '立即登录' : '注册账号'}
          </button>
        </form>
      </div>
    </div>
  );
}
