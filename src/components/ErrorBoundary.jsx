import { Component } from 'react'
import { AlertTriangle, RefreshCw } from 'lucide-react'

export default class ErrorBoundary extends Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error('AquaShield page rendering failed:', error, info)
  }

  render() {
    if (this.state.error) {
      return (
        <main className="content error-boundary">
          <AlertTriangle size={32} />
          <h1>This page could not be displayed</h1>
          <p>Something went wrong while rendering this page. You can try rendering it again.</p>
          <button className="primary-button" type="button" onClick={() => this.setState({ error: null })}>
            <RefreshCw size={16} /> Try again
          </button>
        </main>
      )
    }
    return this.props.children
  }
}
