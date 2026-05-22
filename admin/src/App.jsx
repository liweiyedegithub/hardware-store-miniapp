import React, { useEffect, useMemo, useState } from 'react'
import {
  API_BASE_URL,
  clearToken,
  deleteProduct,
  getMe,
  getProduct,
  getToken,
  listCategories,
  listProducts,
  login,
  saveCategory,
  saveProduct,
  setToken,
  updateProductRecommended,
  updateProductStatus,
  uploadImage
} from './api.js'

const emptyCategoryForm = {
  id: null,
  name: '',
  sort_order: 0,
  status: 'active'
}

const emptyProductForm = {
  id: null,
  name: '',
  category_id: '',
  price: 0,
  unit: '件',
  model: '',
  icon_text: '五',
  brand_source: '',
  material: '',
  length: '',
  width: '',
  height: '',
  load_spec: '',
  feature_1: '',
  feature_2: '',
  feature_3: '',
  description: '',
  status: 'on',
  is_recommended: 0,
  sort_order: 0,
  images: []
}

const productTextFields = [
  ['unit', '单位'],
  ['model', '型号'],
  ['icon_text', '图标文字'],
  ['brand_source', '品牌/产地'],
  ['material', '材质'],
  ['length', '长度'],
  ['width', '宽度'],
  ['height', '高度'],
  ['load_spec', '承重/规格'],
  ['feature_1', '卖点 1'],
  ['feature_2', '卖点 2'],
  ['feature_3', '卖点 3']
]

function getReadableError(error) {
  return error instanceof Error ? error.message : '操作失败，请稍后重试。'
}

function imageUrl(url) {
  if (!url) {
    return ''
  }

  if (/^https?:\/\//i.test(url)) {
    return url
  }

  try {
    return `${new URL(API_BASE_URL).origin}${url}`
  } catch {
    return url
  }
}

function normalizeCategoryForm(category) {
  return {
    id: category?.id || null,
    name: category?.name || '',
    sort_order: category?.sort_order || 0,
    status: category?.status || 'active'
  }
}

function normalizeProductForm(product) {
  return {
    ...emptyProductForm,
    ...product,
    category_id: product?.category_id || '',
    is_recommended: product?.is_recommended ? 1 : 0,
    images: Array.isArray(product?.images) ? product.images : []
  }
}

function productPayload(form) {
  return {
    ...form,
    category_id: form.category_id ? Number(form.category_id) : null,
    price: Number(form.price) || 0,
    sort_order: Number(form.sort_order) || 0,
    is_recommended: form.is_recommended ? 1 : 0,
    images: form.images.filter(Boolean)
  }
}

export default function App() {
  const [token, setCurrentToken] = useState(() => getToken())
  const [admin, setAdmin] = useState(null)
  const [username, setUsername] = useState('admin')
  const [password, setPassword] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isLoadingCatalog, setIsLoadingCatalog] = useState(false)
  const [busyAction, setBusyAction] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const [categories, setCategories] = useState([])
  const [products, setProducts] = useState([])
  const [categoryForm, setCategoryForm] = useState(emptyCategoryForm)
  const [productForm, setProductForm] = useState(emptyProductForm)
  const [filters, setFilters] = useState({
    q: '',
    category_id: '',
    status: ''
  })

  const categoryById = useMemo(() => {
    return new Map(categories.map((category) => [category.id, category]))
  }, [categories])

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

  useEffect(() => {
    if (token && admin) {
      refreshCatalog()
    }
  }, [token, admin])

  async function refreshCatalog(nextFilters = filters) {
    setIsLoadingCatalog(true)
    setError('')

    try {
      const [categoryData, productData] = await Promise.all([
        listCategories(),
        listProducts(nextFilters)
      ])
      setCategories(categoryData?.categories || [])
      setProducts(productData?.products || [])
    } catch (loadError) {
      setError(getReadableError(loadError))
    } finally {
      setIsLoadingCatalog(false)
    }
  }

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
    setCategories([])
    setProducts([])
    setError('')
    setNotice('')
  }

  function updateFilter(field, value) {
    setFilters((current) => ({
      ...current,
      [field]: value
    }))
  }

  async function handleFilterSubmit(event) {
    event.preventDefault()
    await refreshCatalog(filters)
  }

  async function handleCategorySubmit(event) {
    event.preventDefault()
    setBusyAction('category-save')
    setError('')
    setNotice('')

    try {
      await saveCategory({
        ...categoryForm,
        sort_order: Number(categoryForm.sort_order) || 0
      })
      setCategoryForm(emptyCategoryForm)
      setNotice('分类已保存。')
      await refreshCatalog()
    } catch (saveError) {
      setError(getReadableError(saveError))
    } finally {
      setBusyAction('')
    }
  }

  async function editProduct(product) {
    setBusyAction(`product-load-${product.id}`)
    setError('')

    try {
      const data = await getProduct(product.id)
      setProductForm(normalizeProductForm(data?.product || product))
      document.getElementById('product-form')?.scrollIntoView({ behavior: 'smooth' })
    } catch (loadError) {
      setError(getReadableError(loadError))
    } finally {
      setBusyAction('')
    }
  }

  async function handleProductSubmit(event) {
    event.preventDefault()
    setBusyAction('product-save')
    setError('')
    setNotice('')

    try {
      await saveProduct(productPayload(productForm))
      setProductForm(emptyProductForm)
      setNotice('商品已保存。')
      await refreshCatalog()
    } catch (saveError) {
      setError(getReadableError(saveError))
    } finally {
      setBusyAction('')
    }
  }

  async function handleDeleteProduct(product) {
    if (!window.confirm(`确认删除商品「${product.name}」？`)) {
      return
    }

    setBusyAction(`product-delete-${product.id}`)
    setError('')
    setNotice('')

    try {
      await deleteProduct(product.id)
      if (productForm.id === product.id) {
        setProductForm(emptyProductForm)
      }
      setNotice('商品已删除。')
      await refreshCatalog()
    } catch (deleteError) {
      setError(getReadableError(deleteError))
    } finally {
      setBusyAction('')
    }
  }

  async function handleStatusToggle(product) {
    const nextStatus = product.status === 'on' ? 'off' : 'on'
    setBusyAction(`product-status-${product.id}`)
    setError('')

    try {
      const data = await updateProductStatus(product.id, nextStatus)
      replaceProduct(data?.product)
    } catch (statusError) {
      setError(getReadableError(statusError))
    } finally {
      setBusyAction('')
    }
  }

  async function handleRecommendedToggle(product) {
    const nextRecommended = product.is_recommended ? 0 : 1
    setBusyAction(`product-recommended-${product.id}`)
    setError('')

    try {
      const data = await updateProductRecommended(product.id, nextRecommended)
      replaceProduct(data?.product)
    } catch (recommendedError) {
      setError(getReadableError(recommendedError))
    } finally {
      setBusyAction('')
    }
  }

  function replaceProduct(product) {
    if (!product) {
      return
    }

    setProducts((current) => current.map((item) => (item.id === product.id ? product : item)))

    if (productForm.id === product.id) {
      setProductForm(normalizeProductForm(product))
    }
  }

  async function handleImageUpload(event) {
    const file = event.target.files?.[0]
    if (!file) {
      return
    }

    setBusyAction('image-upload')
    setError('')

    try {
      const data = await uploadImage(file, productForm.id)
      const url = data?.image?.url
      if (!url) {
        throw new Error('上传成功但未返回图片地址。')
      }
      setProductForm((current) => ({
        ...current,
        images: [...current.images, url]
      }))
      event.target.value = ''
    } catch (uploadError) {
      setError(getReadableError(uploadError))
    } finally {
      setBusyAction('')
    }
  }

  function removeImage(index) {
    setProductForm((current) => ({
      ...current,
      images: current.images.filter((_, imageIndex) => imageIndex !== index)
    }))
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
    )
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
            <h1>商品与分类管理</h1>
          </div>
          <div className="account-area">
            <span>{admin?.username || '管理员'}</span>
            <button className="secondary-button" onClick={handleLogout} type="button">
              退出
            </button>
          </div>
        </header>

        {error ? <p className="error-message inline-message">{error}</p> : null}
        {notice ? <p className="success-message inline-message">{notice}</p> : null}

        <section className="workspace" id="categories" aria-labelledby="category-title">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Categories</p>
              <h2 id="category-title">分类管理</h2>
            </div>
            <button className="secondary-button" onClick={() => setCategoryForm(emptyCategoryForm)} type="button">
              新建分类
            </button>
          </div>

          <div className="two-column-layout">
            <form className="panel-form" onSubmit={handleCategorySubmit}>
              <h3>{categoryForm.id ? '编辑分类' : '创建分类'}</h3>
              <label>
                <span>分类名称</span>
                <input
                  onChange={(event) => setCategoryForm({ ...categoryForm, name: event.target.value })}
                  required
                  type="text"
                  value={categoryForm.name}
                />
              </label>
              <div className="form-row">
                <label>
                  <span>排序</span>
                  <input
                    onChange={(event) => setCategoryForm({ ...categoryForm, sort_order: event.target.value })}
                    type="number"
                    value={categoryForm.sort_order}
                  />
                </label>
                <label>
                  <span>状态</span>
                  <select
                    onChange={(event) => setCategoryForm({ ...categoryForm, status: event.target.value })}
                    value={categoryForm.status}
                  >
                    <option value="active">启用</option>
                    <option value="inactive">停用</option>
                  </select>
                </label>
              </div>
              <div className="button-row">
                <button disabled={busyAction === 'category-save'} type="submit">
                  {busyAction === 'category-save' ? '保存中...' : '保存分类'}
                </button>
                {categoryForm.id ? (
                  <button className="secondary-button" onClick={() => setCategoryForm(emptyCategoryForm)} type="button">
                    取消编辑
                  </button>
                ) : null}
              </div>
            </form>

            <div className="data-panel">
              <div className="compact-list">
                {categories.map((category) => (
                  <article className="category-item" key={category.id}>
                    <div>
                      <strong>{category.name}</strong>
                      <span>排序 {category.sort_order}</span>
                    </div>
                    <div className="row-actions">
                      <span className={`status-pill ${category.status}`}>
                        {category.status === 'active' ? '启用' : '停用'}
                      </span>
                      <button
                        className="secondary-button compact-button"
                        onClick={() => setCategoryForm(normalizeCategoryForm(category))}
                        type="button"
                      >
                        编辑
                      </button>
                    </div>
                  </article>
                ))}
                {!categories.length && !isLoadingCatalog ? <p className="empty-state">暂无分类。</p> : null}
              </div>
            </div>
          </div>
        </section>

        <section className="workspace" id="products" aria-labelledby="product-title">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Products</p>
              <h2 id="product-title">商品管理</h2>
            </div>
            <button className="secondary-button" onClick={() => setProductForm(emptyProductForm)} type="button">
              新建商品
            </button>
          </div>

          <form className="filter-bar" onSubmit={handleFilterSubmit}>
            <label>
              <span>搜索</span>
              <input
                onChange={(event) => updateFilter('q', event.target.value)}
                placeholder="商品名称"
                type="search"
                value={filters.q}
              />
            </label>
            <label>
              <span>分类</span>
              <select
                onChange={(event) => updateFilter('category_id', event.target.value)}
                value={filters.category_id}
              >
                <option value="">全部分类</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span>状态</span>
              <select onChange={(event) => updateFilter('status', event.target.value)} value={filters.status}>
                <option value="">全部状态</option>
                <option value="on">上架</option>
                <option value="off">下架</option>
              </select>
            </label>
            <button disabled={isLoadingCatalog} type="submit">
              {isLoadingCatalog ? '加载中...' : '筛选'}
            </button>
          </form>

          <div className="product-grid">
            <form className="panel-form product-form" id="product-form" onSubmit={handleProductSubmit}>
              <h3>{productForm.id ? '编辑商品' : '创建商品'}</h3>
              <div className="form-row">
                <label className="wide-field">
                  <span>商品名称</span>
                  <input
                    onChange={(event) => setProductForm({ ...productForm, name: event.target.value })}
                    required
                    type="text"
                    value={productForm.name}
                  />
                </label>
                <label>
                  <span>分类</span>
                  <select
                    onChange={(event) => setProductForm({ ...productForm, category_id: event.target.value })}
                    value={productForm.category_id}
                  >
                    <option value="">未分类</option>
                    {categories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="form-row">
                <label>
                  <span>价格</span>
                  <input
                    min="0"
                    onChange={(event) => setProductForm({ ...productForm, price: event.target.value })}
                    step="0.01"
                    type="number"
                    value={productForm.price}
                  />
                </label>
                <label>
                  <span>排序</span>
                  <input
                    onChange={(event) => setProductForm({ ...productForm, sort_order: event.target.value })}
                    type="number"
                    value={productForm.sort_order}
                  />
                </label>
                <label>
                  <span>状态</span>
                  <select
                    onChange={(event) => setProductForm({ ...productForm, status: event.target.value })}
                    value={productForm.status}
                  >
                    <option value="on">上架</option>
                    <option value="off">下架</option>
                  </select>
                </label>
              </div>

              <label className="toggle-field">
                <input
                  checked={Boolean(productForm.is_recommended)}
                  onChange={(event) => setProductForm({ ...productForm, is_recommended: event.target.checked ? 1 : 0 })}
                  type="checkbox"
                />
                <span>推荐商品</span>
              </label>

              <div className="field-grid">
                {productTextFields.map(([field, label]) => (
                  <label key={field}>
                    <span>{label}</span>
                    <input
                      onChange={(event) => setProductForm({ ...productForm, [field]: event.target.value })}
                      type="text"
                      value={productForm[field]}
                    />
                  </label>
                ))}
              </div>

              <label>
                <span>描述</span>
                <textarea
                  onChange={(event) => setProductForm({ ...productForm, description: event.target.value })}
                  rows="4"
                  value={productForm.description}
                />
              </label>

              <div className="image-manager">
                <label>
                  <span>上传图片</span>
                  <input accept="image/*" disabled={busyAction === 'image-upload'} onChange={handleImageUpload} type="file" />
                </label>
                <div className="image-list">
                  {productForm.images.map((url, index) => (
                    <div className="image-item" key={`${url}-${index}`}>
                      <img alt="" src={imageUrl(url)} />
                      <span>{url}</span>
                      <button className="danger-button compact-button" onClick={() => removeImage(index)} type="button">
                        移除
                      </button>
                    </div>
                  ))}
                  {!productForm.images.length ? <p className="empty-state">尚未添加图片。</p> : null}
                </div>
              </div>

              <div className="button-row">
                <button disabled={busyAction === 'product-save'} type="submit">
                  {busyAction === 'product-save' ? '保存中...' : '保存商品'}
                </button>
                {productForm.id ? (
                  <button className="secondary-button" onClick={() => setProductForm(emptyProductForm)} type="button">
                    取消编辑
                  </button>
                ) : null}
              </div>
            </form>

            <div className="data-panel product-list-panel">
              {products.map((product) => (
                <article className="product-card" key={product.id}>
                  <div className="product-cover">
                    {product.images?.[0] ? <img alt="" src={imageUrl(product.images[0])} /> : <span>{product.icon_text || '五'}</span>}
                  </div>
                  <div className="product-summary">
                    <div className="product-title-row">
                      <div>
                        <h3>{product.name}</h3>
                        <p>{product.category_name || categoryById.get(product.category_id)?.name || '未分类'}</p>
                      </div>
                      <strong>¥{Number(product.price || 0).toFixed(2)}</strong>
                    </div>
                    <div className="meta-row">
                      <span>{product.model || '无型号'}</span>
                      <span>{product.unit || '件'}</span>
                      {product.is_recommended ? <span className="recommend-pill">推荐</span> : null}
                    </div>
                    <div className="row-actions product-actions">
                      <button
                        className={product.status === 'on' ? 'secondary-button compact-button' : 'compact-button'}
                        disabled={busyAction === `product-status-${product.id}`}
                        onClick={() => handleStatusToggle(product)}
                        type="button"
                      >
                        {product.status === 'on' ? '下架' : '上架'}
                      </button>
                      <button
                        className="secondary-button compact-button"
                        disabled={busyAction === `product-recommended-${product.id}`}
                        onClick={() => handleRecommendedToggle(product)}
                        type="button"
                      >
                        {product.is_recommended ? '取消推荐' : '推荐'}
                      </button>
                      <button
                        className="secondary-button compact-button"
                        disabled={busyAction === `product-load-${product.id}`}
                        onClick={() => editProduct(product)}
                        type="button"
                      >
                        编辑
                      </button>
                      <button
                        className="danger-button compact-button"
                        disabled={busyAction === `product-delete-${product.id}`}
                        onClick={() => handleDeleteProduct(product)}
                        type="button"
                      >
                        删除
                      </button>
                    </div>
                  </div>
                </article>
              ))}
              {!products.length && !isLoadingCatalog ? <p className="empty-state">暂无商品。</p> : null}
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}
