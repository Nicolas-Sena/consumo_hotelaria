import { useState, useEffect } from 'react'
import { supabase } from './supabase'
import './App.css'

const TARIFAS = { sabesp: 29.90, poco: 29.90, gas: 7.70, energia: 0.07 }
const MESES   = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho',
                 'Julho','Agosto','Setembro','Outubro','Novembro','Dezembro']

function calcVal(vol, tarifa) {
  const v = parseFloat(vol)
  return isNaN(v) ? '' : (v * tarifa).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

function fmt(val) {
  if (!val && val !== 0) return '—'
  return Number(val).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}
function fmtN(val, dec = 0) {
  if (!val && val !== 0) return '—'
  return Number(val).toLocaleString('pt-BR', { minimumFractionDigits: dec, maximumFractionDigits: dec })
}

// ──────────────────────────────────────────
// LOGIN
// ──────────────────────────────────────────
function Login({ onLogin }) {
  const [email, setEmail]     = useState('admin@hotel.com')
  const [senha, setSenha]     = useState('')
  const [erro, setErro]       = useState('')
  const [loading, setLoading] = useState(false)

  async function entrar() {
    setErro(''); setLoading(true)
    const { error } = await supabase.auth.signInWithPassword({ email, password: senha })
    if (error) setErro('Email ou senha incorretos.')
    setLoading(false)
  }

  return (
    <div className="login-bg">
      <div className="login-card">
        <div className="login-logo">
          <span className="login-tag">SISTEMA</span>
          <h2>Relatório de Consumo</h2>
          <p>Gestão Hoteleira • 2026</p>
        </div>
        <label>Email</label>
        <input value={email} onChange={e => setEmail(e.target.value)} type="email" />
        <label>Senha</label>
        <input value={senha} onChange={e => setSenha(e.target.value)} type="password"
               onKeyDown={e => e.key === 'Enter' && entrar()} />
        {erro && <div className="erro">{erro}</div>}
        <button className="btn-primary" onClick={entrar} disabled={loading}>
          {loading ? 'Entrando...' : 'Entrar no Sistema'}
        </button>
      </div>
    </div>
  )
}

// ──────────────────────────────────────────
// DASHBOARD
// ──────────────────────────────────────────
function Dashboard({ dados }) {
  if (!dados.length) return (
    <div className="empty">Nenhum dado lançado ainda. Use a tela "Lançar Dados" para começar.</div>
  )

  const ultimo  = dados[0]
  const anterior = dados[1]

  const totalUltimo = (ultimo.sabesp_val||0)+(ultimo.poco_val||0)+
                      (ultimo.gas_val||0)+(ultimo.energia_pool_val||0)+(ultimo.energia_cond_val||0)
  const totalAnt    = anterior ? (anterior.sabesp_val||0)+(anterior.poco_val||0)+
                      (anterior.gas_val||0)+(anterior.energia_pool_val||0)+(anterior.energia_cond_val||0) : null
  const varPct      = totalAnt ? ((totalUltimo - totalAnt) / totalAnt * 100).toFixed(1) : null
  const paxCusto    = ultimo.pax ? (totalUltimo / ultimo.pax).toFixed(2) : null

  return (
    <div>
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Último mês</div>
          <div className="kpi-value">{ultimo.mes}/{ultimo.ano}</div>
          <div className="kpi-sub">{fmtN(ultimo.pax)} hóspedes</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Custo total</div>
          <div className="kpi-value">{fmt(totalUltimo)}</div>
          {varPct && <div className="kpi-sub">
            <span className={parseFloat(varPct) > 0 ? 'up' : 'down'}>
              {parseFloat(varPct) > 0 ? '▲' : '▼'} {Math.abs(varPct)}%
            </span> vs mês anterior
          </div>}
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Custo por PAX</div>
          <div className="kpi-value">{paxCusto ? `R$ ${paxCusto}` : '—'}</div>
          <div className="kpi-sub">por hóspede</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Meses lançados</div>
          <div className="kpi-value">{dados.length}</div>
          <div className="kpi-sub">de 12 em 2026</div>
        </div>
      </div>

      <div className="table-card">
        <table>
          <thead>
            <tr>
              <th>Mês/Ano</th>
              <th>SABESP</th>
              <th>Poço Art.</th>
              <th>Gás</th>
              <th>Energia POOL</th>
              <th>Energia Cond.</th>
              <th>PAX</th>
              <th>Total</th>
              <th>R$/PAX</th>
            </tr>
          </thead>
          <tbody>
            {dados.map((d, i) => {
              const tot = (d.sabesp_val||0)+(d.poco_val||0)+(d.gas_val||0)+
                          (d.energia_pool_val||0)+(d.energia_cond_val||0)
              const rpp = d.pax ? (tot/d.pax).toFixed(2) : null
              return (
                <tr key={d.id}>
                  <td><strong>{d.mes}/{d.ano}</strong></td>
                  <td>{fmt(d.sabesp_val)}</td>
                  <td>{fmt(d.poco_val)}</td>
                  <td>{fmt(d.gas_val)}</td>
                  <td>{fmt(d.energia_pool_val)}</td>
                  <td>{fmt(d.energia_cond_val)}</td>
                  <td>{fmtN(d.pax)}</td>
                  <td><strong>{fmt(tot)}</strong></td>
                  <td className="muted">{rpp ? `R$ ${rpp}` : '—'}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// ──────────────────────────────────────────
// FORMULÁRIO
// ──────────────────────────────────────────
function Lancar({ onSalvo }) {
  const [form, setForm] = useState({ mes: 'Janeiro', ano: 2026 })
  const [loading, setLoading] = useState(false)
  const [ok, setOk] = useState(false)
  const [erro, setErro] = useState('')

  function set(k, v) { setForm(f => ({ ...f, [k]: v })) }

  function volChange(volKey, valKey, tarifa, v) {
    const num = parseFloat(v)
    setForm(f => ({
      ...f,
      [volKey]: v,
      [valKey]: isNaN(num) ? '' : +(num * tarifa).toFixed(2)
    }))
  }

  async function salvar() {
    setErro(''); setLoading(true)
    const row = {
      mes:  form.mes,
      ano:  parseInt(form.ano) || 2026,
      sabesp_vol:       parseFloat(form.sabesp_vol)      || null,
      sabesp_val:       parseFloat(form.sabesp_val)      || null,
      poco_vol:         parseFloat(form.poco_vol)        || null,
      poco_val:         parseFloat(form.poco_val)        || null,
      gas_vol:          parseFloat(form.gas_vol)         || null,
      gas_val:          parseFloat(form.gas_val)         || null,
      energia_pool_vol: parseFloat(form.energia_pool_vol)|| null,
      energia_pool_val: parseFloat(form.energia_pool_val)|| null,
      energia_cond_vol: parseFloat(form.energia_cond_vol)|| null,
      energia_cond_val: parseFloat(form.energia_cond_val)|| null,
      pax:              parseInt(form.pax)               || null,
      preventivas:      parseInt(form.preventivas)       || null,
      os:               parseInt(form.os)                || null,
    }
    const { error } = await supabase.from('consumo').insert([row])
    setLoading(false)
    if (error) { setErro('Erro ao salvar: ' + error.message); return }
    setOk(true)
    setTimeout(() => setOk(false), 3000)
    setForm({ mes: 'Janeiro', ano: 2026 })
    onSalvo()
  }

  return (
    <div className="form-card">
      <h3>Lançar dados mensais</h3>
      <p>Preencha os volumes — os valores em R$ calculam automaticamente.</p>

      {ok  && <div className="banner-ok">✅ Dados salvos com sucesso!</div>}
      {erro && <div className="erro">{erro}</div>}

      <div className="fsec">Período</div>
      <div className="fgrid">
        <div className="fg">
          <label>Mês</label>
          <select value={form.mes} onChange={e => set('mes', e.target.value)}>
            {MESES.map(m => <option key={m}>{m}</option>)}
          </select>
        </div>
        <div className="fg">
          <label>Hóspedes (PAX)</label>
          <input type="number" placeholder="Ex: 5354" value={form.pax||''} onChange={e => set('pax', e.target.value)} />
        </div>
      </div>

      <div className="fsec">💧 Água</div>
      <div className="fgrid">
        <div className="fg">
          <label>SABESP — Volume (m³)</label>
          <input type="number" placeholder="Ex: 546" value={form.sabesp_vol||''}
            onChange={e => volChange('sabesp_vol','sabesp_val', TARIFAS.sabesp, e.target.value)} />
          <span className="hint">Tarifa: R$ 29,90/m³</span>
        </div>
        <div className="fg">
          <label>SABESP — Valor (R$)</label>
          <input readOnly value={form.sabesp_val ? calcVal(form.sabesp_vol, TARIFAS.sabesp) : ''} placeholder="Calculado automaticamente" className="readonly" />
        </div>
        <div className="fg">
          <label>Poço Artesiano — Volume (m³)</label>
          <input type="number" placeholder="Ex: 1853" value={form.poco_vol||''}
            onChange={e => volChange('poco_vol','poco_val', TARIFAS.poco, e.target.value)} />
          <span className="hint">Tarifa: R$ 29,90/m³</span>
        </div>
        <div className="fg">
          <label>Poço Artesiano — Valor (R$)</label>
          <input readOnly value={form.poco_val ? calcVal(form.poco_vol, TARIFAS.poco) : ''} placeholder="Calculado automaticamente" className="readonly" />
        </div>
      </div>

      <div className="fsec">🔥 Gás</div>
      <div className="fgrid">
        <div className="fg">
          <label>Volume (m³)</label>
          <input type="number" placeholder="Ex: 1869" value={form.gas_vol||''}
            onChange={e => volChange('gas_vol','gas_val', TARIFAS.gas, e.target.value)} />
          <span className="hint">Tarifa: R$ 7,70/m³</span>
        </div>
        <div className="fg">
          <label>Valor (R$)</label>
          <input readOnly value={form.gas_val ? calcVal(form.gas_vol, TARIFAS.gas) : ''} placeholder="Calculado automaticamente" className="readonly" />
        </div>
      </div>

      <div className="fsec">⚡ Energia Elétrica</div>
      <div className="fgrid">
        <div className="fg">
          <label>POOL — Volume (KWh)</label>
          <input type="number" placeholder="Ex: 280000" value={form.energia_pool_vol||''}
            onChange={e => volChange('energia_pool_vol','energia_pool_val', TARIFAS.energia, e.target.value)} />
          <span className="hint">Tarifa: R$ 0,07/KWh</span>
        </div>
        <div className="fg">
          <label>POOL — Valor (R$)</label>
          <input readOnly value={form.energia_pool_val ? calcVal(form.energia_pool_vol, TARIFAS.energia) : ''} placeholder="Calculado automaticamente" className="readonly" />
        </div>
        <div className="fg">
          <label>CONDOMÍNIO — Volume (KWh)</label>
          <input type="number" placeholder="Ex: 154609" value={form.energia_cond_vol||''}
            onChange={e => volChange('energia_cond_vol','energia_cond_val', TARIFAS.energia, e.target.value)} />
          <span className="hint">Tarifa: R$ 0,07/KWh</span>
        </div>
        <div className="fg">
          <label>CONDOMÍNIO — Valor (R$)</label>
          <input readOnly value={form.energia_cond_val ? calcVal(form.energia_cond_vol, TARIFAS.energia) : ''} placeholder="Calculado automaticamente" className="readonly" />
        </div>
      </div>

      <div className="fsec">🔧 Manutenção</div>
      <div className="fgrid">
        <div className="fg">
          <label>Manutenções Preventivas</label>
          <input type="number" placeholder="Ex: 42" value={form.preventivas||''} onChange={e => set('preventivas', e.target.value)} />
        </div>
        <div className="fg">
          <label>Ordens de Serviço (OS)</label>
          <input type="number" placeholder="Ex: 335" value={form.os||''} onChange={e => set('os', e.target.value)} />
        </div>
      </div>

      <div className="factions">
        <button className="btn-primary" onClick={salvar} disabled={loading}>
          {loading ? 'Salvando...' : 'Salvar lançamento'}
        </button>
        <button className="btn-sec" onClick={() => setForm({ mes: 'Janeiro', ano: 2026 })}>
          Limpar
        </button>
      </div>
    </div>
  )
}

// ──────────────────────────────────────────
// APP PRINCIPAL
// ──────────────────────────────────────────
export default function App() {
  const [session, setSession] = useState(null)
  const [page, setPage]       = useState('dashboard')
  const [dados, setDados]     = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (session) carregarDados()
  }, [session])

  async function carregarDados() {
    setLoading(true)
    const { data } = await supabase
      .from('consumo')
      .select('*')
      .order('ano', { ascending: false })
      .order('created_at', { ascending: false })
    setDados(data || [])
    setLoading(false)
  }

  if (!session) return <Login onLogin={() => {}} />

  const email = session.user.email
  const pages = {
    dashboard: { label: 'Dashboard',    icon: '📊' },
    lancar:    { label: 'Lançar Dados', icon: '✏️' },
    historico: { label: 'Histórico',    icon: '📋' },
  }

  return (
    <div className="app">
      <div className="sidebar">
        <div className="sb-logo">
          <span className="sb-tag">CONSUMO</span>
          <div className="sb-title">Gestão<br />Hoteleira</div>
        </div>
        <nav>
          {Object.entries(pages).map(([key, { label, icon }]) => (
            <div key={key} className={`nav-item ${page === key ? 'active' : ''}`}
              onClick={() => setPage(key)}>
              <span>{icon}</span> {label}
            </div>
          ))}
        </nav>
        <div className="sb-user">
          <strong>{email.split('@')[0]}</strong>
          <span>{email}</span>
        </div>
      </div>

      <div className="main">
        <div className="topbar">
          <h1>{pages[page]?.label}</h1>
          <button className="btn-logout" onClick={() => supabase.auth.signOut()}>Sair</button>
        </div>

        <div className="content">
          {loading && <div className="empty">Carregando dados...</div>}
          {!loading && page === 'dashboard'  && <Dashboard dados={dados} />}
          {!loading && page === 'lancar'     && <Lancar onSalvo={carregarDados} />}
          {!loading && page === 'historico'  && <Dashboard dados={dados} />}
        </div>
      </div>
    </div>
  )
}
