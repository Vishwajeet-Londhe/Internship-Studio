import type { ReactNode } from 'react'
import './AuthCard.css'

interface AuthCardProps {
  title: string
  subtitle: string
  children: ReactNode
  footer: ReactNode
}

const AuthCard = ({ title, subtitle, children, footer }: AuthCardProps) => {
  return (
    <section className="auth-card">
      <header className="auth-card__header">
        <p className="auth-card__eyebrow">Internship Studio</p>
        <h1>{title}</h1>
        <p className="auth-card__subtitle">{subtitle}</p>
      </header>
      <div className="auth-card__body">{children}</div>
      <footer className="auth-card__footer">{footer}</footer>
    </section>
  )
}

export default AuthCard
