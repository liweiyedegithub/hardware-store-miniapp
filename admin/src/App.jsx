import { useEffect, useState } from 'react'
import { clearToken, getMe, getToken, login, setToken } from './api.js'

function getReadableError(error) {
  return error instanceof Error ? error.message : '操作失败，请稍后重试。'
}

export default function App() {
  const [token, setCurrentToken] = useState(() => getToken())
  const [admin, setAdmin] = useState(null)
  const [username, setUsername] = useState('admin')
  const [password, setPassword] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let isMounted = true

    async function loadCurrentUser() {
      if (!token) {
        setAdmin(null)
        return
      }

      try {
        const data = await getMe()
        if (isMounted) {
          setAdmin(data?.admin || data)
        }
      } catch (loadError) {
        clearToken()
        if (isMounted) {
          setCurrentToken(null)
          setAdmin(null)
          setError(getReadableError(loadError))
        }
      }
    }

    loadCurrentUser()

    return () => {
      isMounted = false
    }
  }, [token])

  async function handleLogin(event) {
    event.preventDefault()
    setIsSubmitting(true)
    setError('')

    try {
      const data = await login({ username, password })
      const nextToken = data?.token

      if (!nextToken) {
        throw new Error('登录成功但未返回访问令牌。')
      }

      setToken(nextToken)
      setCurrentToken(nextToken)
      setAdmin(data.admin)
      setPassword('')
    } catch (loginError) {
      setError(getReadableError(loginError))
    } finally {
      setIsSubmitting(false)
    }
  }

  function handleLogout() {
    clearToken()
    setCurrentToken(null)
    setAdmin(null)
    setError('')
  }

  if (!token) {
    return (
      <main className="login-page">
        <section className="login-panel" aria-labelledby="login-title">
          <div>
            <p className="eyebrow">Admin Console</p>
            <h1 id="login-title">五金商店后台</h1>
            <p className="login-copy">登录后管理商品、分类和后续运营配置。</p>
          </div>

          <form className="login-form" onSubmit={handleLogin}>
            <label>
              <span>用户名</span>
              <input
                autoComplete="username"
                onChange={(event) => setUsername(event.target.value)}
                placeholder="admin"
                required
                type="text"
                value={username}
              />
            </label>

            <label>
              <span>密码</span>
              <input
                autoComplete="current-password"
                onChange={(event) => setPassword(event.target.value)}
                placeholder="请输入密码"
                required
                type="password"
                value={password}
              />
            </label>

            {error ? <p className="error-message">{error}</p> : null}

            <button disabled={isSubmitting} type="submit">
              {isSubmitting ? '登录中...' : '登录'}
            </button>
          </form>
        </section>
      </main>
    );
  }

  return (
    <div className="admin-shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">五</span>
          <div>
            <strong>五金商店</strong>
            <span>管理后台</span>
          </div>
        </div>

        <nav className="nav-list" aria-label="后台导航">
          <a className="nav-item active" href="#products">
            商品管理
          </a>
          <a className="nav-item" href="#categories">
            分类管理
          </a>
        </nav>
      </aside>

      <main className="dashboard">
        <header className="topbar">
          <div>
            <p className="eyebrow">Dashboard</p>
            <h1>后台概览</h1>
          </div>
          <div className="account-area">
            <span>{admin?.username || '管理员'}</span>
            <button className="secondary-button" onClick={handleLogout} type="button">
              退出
            </button>
          </div>
        </header>

        {error ? <p className="error-message inline-error">{error}</p> : null}

        <section className="workspace" aria-label="管理入口">
          <div className="section-heading">
            <h2>管理模块</h2>
            <p>Task 4 仅建立后台基础框架，商品与分类的完整功能将在后续任务接入。</p>
          </div>

          <div className="module-grid">
            <article className="module-card" id="products">
              <span className="module-kicker">Products</span>
              <h3>商品管理</h3>
              <p>预留商品列表、上下架、库存与价格维护入口。</p>
            </article>

            <article className="module-card" id="categories">
              <span className="module-kicker">Categories</span>
              <h3>分类管理</h3>
              <p>预留分类排序、展示状态和层级维护入口。</p>
            </article>
          </div>
        </section>
      </main>
    </div>
  );
}
