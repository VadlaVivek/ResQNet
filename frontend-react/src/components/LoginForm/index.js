import {Component} from 'react'
import Cookies from 'js-cookie'
import {Redirect} from 'react-router-dom'
import {BsShieldCheck} from 'react-icons/bs'

import {apiFetch} from '../../config/api'
import ResQNetContext from '../../context/ResQNetContext'
import './index.css'

const VOLUNTEER_SKILLS = [
  'First Aid',
  'Medical Support',
  'Search and Rescue',
  'Food Distribution',
  'Shelter Support',
  'Transportation',
  'Communication',
  'Other',
]

class LoginForm extends Component {
  state = {
    activeMode: 'LOGIN', // LOGIN | CITIZEN | VOLUNTEER | ORGANIZATION
    email: '',
    password: '',
    confirmPassword: '',
    fullName: '',
    phone: '',
    skills: [],
    trainingDetails: '',
    organizationName: '',
    organizationAddress: '',
    registrationNumber: '',
    isSubmitting: false,
    showError: false,
    errorMsg: '',
    successMsg: '',
  }

  switchMode = activeMode => {
    this.setState({
      activeMode,
      showError: false,
      errorMsg: '',
      successMsg: '',
    })
  }

  toggleSkill = skill => {
    this.setState(prev => {
      const exists = prev.skills.includes(skill)
      return {
        skills: exists
          ? prev.skills.filter(item => item !== skill)
          : [...prev.skills, skill],
      }
    })
  }

  submitLogin = async (event, refreshUser) => {
    event.preventDefault()
    const {email, password} = this.state
    this.setState({isSubmitting: true, showError: false, errorMsg: ''})

    const result = await apiFetch('/users/login', {
      method: 'POST',
      body: {email: email.trim(), password},
      skipAuth: true,
    })

    if (!result.ok) {
      this.setState({
        isSubmitting: false,
        showError: true,
        errorMsg: result.error,
      })
      return
    }

    Cookies.set('jwt_token', result.data.access_token, {expires: 1})
    await refreshUser()
    this.setState({isSubmitting: false})
    this.props.history.replace('/')
  }

  submitSignup = async event => {
    event.preventDefault()
    const {
      activeMode,
      fullName,
      email,
      phone,
      password,
      confirmPassword,
      skills,
      trainingDetails,
      organizationName,
      organizationAddress,
      registrationNumber,
    } = this.state

    if (fullName.trim().length < 2) {
      this.setState({showError: true, errorMsg: 'Enter your full name.'})
      return
    }
    if (password.length < 8) {
      this.setState({
        showError: true,
        errorMsg: 'Password must be at least 8 characters.',
      })
      return
    }
    if (password !== confirmPassword) {
      this.setState({showError: true, errorMsg: 'Passwords do not match.'})
      return
    }
    if (phone.trim().length < 7 || phone.trim().length > 20) {
      this.setState({
        showError: true,
        errorMsg: 'Enter a valid phone number (7–20 characters).',
      })
      return
    }

    let endpoint = '/users/'
    let payload = {
      full_name: fullName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      password,
    }

    if (activeMode === 'VOLUNTEER') {
      endpoint = '/users/register-volunteer'
      payload = {
        ...payload,
        skills,
        training_details: trainingDetails.trim() || null,
      }
    } else if (activeMode === 'ORGANIZATION') {
      if (
        organizationName.trim().length < 2 ||
        organizationAddress.trim().length < 2
      ) {
        this.setState({
          showError: true,
          errorMsg: 'Enter organization name and address.',
        })
        return
      }
      endpoint = '/users/register-organization'
      payload = {
        ...payload,
        organization_name: organizationName.trim(),
        organization_address: organizationAddress.trim(),
        registration_number: registrationNumber.trim() || null,
      }
    }

    this.setState({
      isSubmitting: true,
      showError: false,
      errorMsg: '',
      successMsg: '',
    })

    const result = await apiFetch(endpoint, {
      method: 'POST',
      body: payload,
      skipAuth: true,
    })

    if (!result.ok) {
      this.setState({
        isSubmitting: false,
        showError: true,
        errorMsg: result.error,
      })
      return
    }

    this.setState({
      isSubmitting: false,
      activeMode: 'LOGIN',
      password: '',
      confirmPassword: '',
      successMsg:
        activeMode === 'CITIZEN'
          ? 'Citizen account created! Sign in with your email and password.'
          : 'Application submitted! Sign in to view your pending verification status.',
    })
  }

  render() {
    const jwtToken = Cookies.get('jwt_token')
    if (jwtToken !== undefined) {
      return <Redirect to="/" />
    }

    const {
      activeMode,
      email,
      password,
      confirmPassword,
      fullName,
      phone,
      skills,
      trainingDetails,
      organizationName,
      organizationAddress,
      registrationNumber,
      isSubmitting,
      showError,
      errorMsg,
      successMsg,
    } = this.state

    return (
      <ResQNetContext.Consumer>
        {value => (
          <div className="rq-login-page">
            <div className="rq-login-showcase">
              <div className="rq-login-badge">
                <BsShieldCheck /> AI-Assisted Disaster Relief Platform
              </div>
              <h1 className="rq-login-hero-title">
                Coordinate rapid relief with <span>ResQNet</span>
              </h1>
              <p className="rq-login-hero-text">
                Real-time emergency intake, shelter capacity tracking,
                human-approved AI allocation proposals, and policy RAG search in
                one unified command interface.
              </p>
              <div className="rq-login-highlights">
                <div className="rq-highlight-item">
                  <strong>6 Role Portals</strong>
                  <span>Citizens, Volunteers, NGOs, Shelters & Staff</span>
                </div>
                <div className="rq-highlight-item">
                  <strong>Human-in-the-Loop</strong>
                  <span>AI recommendations require human approval</span>
                </div>
                <div className="rq-highlight-item">
                  <strong>Live GIS Map</strong>
                  <span>Verified disaster, shelter & request GPS markers</span>
                </div>
              </div>
            </div>

            <div className="rq-auth-card">
              <div className="rq-auth-tabs">
                <button
                  type="button"
                  className={`rq-auth-tab ${
                    activeMode === 'LOGIN' ? 'rq-auth-tab-active' : ''
                  }`}
                  onClick={() => this.switchMode('LOGIN')}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  className={`rq-auth-tab ${
                    activeMode === 'CITIZEN' ? 'rq-auth-tab-active' : ''
                  }`}
                  onClick={() => this.switchMode('CITIZEN')}
                >
                  Citizen
                </button>
                <button
                  type="button"
                  className={`rq-auth-tab ${
                    activeMode === 'VOLUNTEER' ? 'rq-auth-tab-active' : ''
                  }`}
                  onClick={() => this.switchMode('VOLUNTEER')}
                >
                  Volunteer
                </button>
                <button
                  type="button"
                  className={`rq-auth-tab ${
                    activeMode === 'ORGANIZATION' ? 'rq-auth-tab-active' : ''
                  }`}
                  onClick={() => this.switchMode('ORGANIZATION')}
                >
                  NGO / Org
                </button>
              </div>

              {successMsg && <div className="rq-alert-success">{successMsg}</div>}
              {showError && <div className="rq-alert-error">*{errorMsg}</div>}

              {activeMode === 'LOGIN' ? (
                <form
                  onSubmit={event => this.submitLogin(event, value.refreshUser)}
                >
                  <h2 className="rq-auth-heading">Welcome back</h2>
                  <p className="rq-auth-sub">
                    Sign in to access your ResQNet dashboard.
                  </p>

                  <div className="rq-form-group">
                    <label className="rq-field-label" htmlFor="login-email">
                      Email Address
                    </label>
                    <input
                      id="login-email"
                      type="email"
                      required
                      className="rq-input"
                      value={email}
                      onChange={e => this.setState({email: e.target.value})}
                      placeholder="you@example.com"
                    />
                  </div>

                  <div className="rq-form-group">
                    <label className="rq-field-label" htmlFor="login-password">
                      Password
                    </label>
                    <input
                      id="login-password"
                      type="password"
                      required
                      className="rq-input"
                      value={password}
                      onChange={e => this.setState({password: e.target.value})}
                      placeholder="Enter your password"
                    />
                  </div>

                  <button
                    type="submit"
                    className="rq-btn-primary rq-full-btn"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? 'Signing in...' : 'Login to ResQNet'}
                  </button>
                </form>
              ) : (
                <form onSubmit={this.submitSignup}>
                  <h2 className="rq-auth-heading">
                    {activeMode === 'CITIZEN' && 'Create Citizen Account'}
                    {activeMode === 'VOLUNTEER' && 'Become a Volunteer'}
                    {activeMode === 'ORGANIZATION' && 'Register Organization / NGO'}
                  </h2>

                  <div className="rq-form-group">
                    <label className="rq-field-label">Full Name</label>
                    <input
                      type="text"
                      required
                      className="rq-input"
                      value={fullName}
                      onChange={e => this.setState({fullName: e.target.value})}
                      placeholder="Full name"
                    />
                  </div>

                  <div className="rq-auth-row">
                    <div className="rq-form-group">
                      <label className="rq-field-label">Email</label>
                      <input
                        type="email"
                        required
                        className="rq-input"
                        value={email}
                        onChange={e => this.setState({email: e.target.value})}
                        placeholder="Email address"
                      />
                    </div>
                    <div className="rq-form-group">
                      <label className="rq-field-label">Phone</label>
                      <input
                        type="text"
                        required
                        className="rq-input"
                        value={phone}
                        onChange={e => this.setState({phone: e.target.value})}
                        placeholder="+91 9876543210"
                      />
                    </div>
                  </div>

                  <div className="rq-auth-row">
                    <div className="rq-form-group">
                      <label className="rq-field-label">Password</label>
                      <input
                        type="password"
                        required
                        className="rq-input"
                        value={password}
                        onChange={e =>
                          this.setState({password: e.target.value})
                        }
                        placeholder="Min 8 chars"
                      />
                    </div>
                    <div className="rq-form-group">
                      <label className="rq-field-label">Confirm</label>
                      <input
                        type="password"
                        required
                        className="rq-input"
                        value={confirmPassword}
                        onChange={e =>
                          this.setState({confirmPassword: e.target.value})
                        }
                        placeholder="Repeat password"
                      />
                    </div>
                  </div>

                  {activeMode === 'VOLUNTEER' && (
                    <>
                      <div className="rq-form-group">
                        <label className="rq-field-label">Skills</label>
                        <div className="rq-skill-chips">
                          {VOLUNTEER_SKILLS.map(skill => {
                            const selected = skills.includes(skill)
                            return (
                              <button
                                key={skill}
                                type="button"
                                className={`rq-skill-chip ${
                                  selected ? 'rq-skill-chip-active' : ''
                                }`}
                                onClick={() => this.toggleSkill(skill)}
                              >
                                {skill}
                              </button>
                            )
                          })}
                        </div>
                      </div>
                      <div className="rq-form-group">
                        <label className="rq-field-label">
                          Training & Certifications
                        </label>
                        <textarea
                          rows={2}
                          className="rq-textarea"
                          value={trainingDetails}
                          onChange={e =>
                            this.setState({trainingDetails: e.target.value})
                          }
                        />
                      </div>
                    </>
                  )}

                  {activeMode === 'ORGANIZATION' && (
                    <>
                      <div className="rq-form-group">
                        <label className="rq-field-label">
                          Organization Name
                        </label>
                        <input
                          type="text"
                          required
                          className="rq-input"
                          value={organizationName}
                          onChange={e =>
                            this.setState({organizationName: e.target.value})
                          }
                        />
                      </div>
                      <div className="rq-form-group">
                        <label className="rq-field-label">
                          Organization Address
                        </label>
                        <input
                          type="text"
                          required
                          className="rq-input"
                          value={organizationAddress}
                          onChange={e =>
                            this.setState({organizationAddress: e.target.value})
                          }
                        />
                      </div>
                      <div className="rq-form-group">
                        <label className="rq-field-label">
                          Registration Number (optional)
                        </label>
                        <input
                          type="text"
                          className="rq-input"
                          value={registrationNumber}
                          onChange={e =>
                            this.setState({registrationNumber: e.target.value})
                          }
                        />
                      </div>
                    </>
                  )}

                  <button
                    type="submit"
                    className="rq-btn-primary rq-full-btn"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? 'Submitting...' : 'Submit Registration'}
                  </button>
                </form>
              )}
            </div>
          </div>
        )}
      </ResQNetContext.Consumer>
    )
  }
}

export default LoginForm
