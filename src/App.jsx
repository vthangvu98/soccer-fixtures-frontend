import { useState, useEffect } from 'react';
import './App.css';

// Simulated API service
const api = {
  leagues: {
    getAll: async () => {
      const response = await fetch('/leagues');
      return response.json();
    }
  },
  teams: {
    getByLeague: async (leagueId) => {
      const response = await fetch(`/teams?leagueId=${leagueId}`);
      return response.json();
    }
  },
  subscriptions: {
    subscribe: async (data) => {
      const response = await fetch('/api/subscriptions/email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      if (!response.ok) throw new Error('Subscription failed');
      return response.json();
    }
  }
};

export default function SoccerSubscriptionApp() {
  const [leagues, setLeagues] = useState([]);
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState('');
  const [timezone, setTimezone] = useState('America/New_York');
  const [selectedType, setSelectedType] = useState('TEAM');
  const [selectedIds, setSelectedIds] = useState([]); // Changed to array for multiple selections
  const [minutesBefore, setMinutesBefore] = useState(60);
  const [searchTerm, setSearchTerm] = useState('');
  const [leagueSearchTerm, setLeagueSearchTerm] = useState('');
  const [notification, setNotification] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadLeagues();
  }, []);

  const loadLeagues = async () => {
    try {
      const data = await api.leagues.getAll();
      setLeagues(data);
      setLoading(false);
    } catch (error) {
      console.error('Error loading leagues:', error);
      showNotification('Failed to load leagues', 'error');
      setLoading(false);
    }
  };

  const loadAllTeams = async () => {
    try {
      const response = await fetch('/teams');
      const data = await response.json();
      setTeams(data);
    } catch (error) {
      console.error('Error loading all teams:', error);
      showNotification('Failed to load teams', 'error');
    }
  };

  useEffect(() => {
    if (selectedType === 'TEAM') {
      loadAllTeams();
    }
  }, [selectedType]);

  const toggleSelection = (id) => {
    const idStr = id.toString();
    if (selectedIds.includes(idStr)) {
      setSelectedIds(selectedIds.filter(i => i !== idStr));
    } else {
      setSelectedIds([...selectedIds, idStr]);
    }
  };

  const handleSubscribe = async () => {
    if (!email || selectedIds.length === 0) {
      showNotification('Please fill in all required fields and select at least one item', 'error');
      return;
    }

    setSubmitting(true);

    try {
      // Subscribe to each selected item
      const promises = selectedIds.map(id =>
        api.subscriptions.subscribe({
          email,
          targetType: selectedType,
          targetId: parseInt(id),
          minutesBeforeKickoff: minutesBefore,
          timezone,
        })
      );

      await Promise.all(promises);

      showNotification(
        `🎉 Successfully subscribed to ${selectedIds.length} ${selectedType === 'TEAM' ? 'team(s)' : 'league(s)'}!`,
        'success'
      );
      resetForm();
    } catch (error) {
      showNotification(error.message || 'Failed to subscribe', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const showNotification = (message, type) => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 5000);
  };

  const resetForm = () => {
    setEmail('');
    setSelectedIds([]);
    setSelectedLeagueForTeams('');
    setTeams([]);
    setMinutesBefore(60);
    setSearchTerm('');
  };

  const filteredLeagues = leagues.filter(league =>
    league.name.toLowerCase().includes(leagueSearchTerm.toLowerCase()) ||
    league.country?.toLowerCase().includes(leagueSearchTerm.toLowerCase())
  );

  const filteredTeams = teams.filter(team =>
    team.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const timezones = [
    'UTC', 'America/New_York', 'America/Chicago', 'America/Los_Angeles',
    'Europe/London', 'Europe/Paris', 'Asia/Tokyo', 'Australia/Sydney',
  ];

  return (
    <>

      <div className="app-container">
        <div className="content-wrapper">
          <div className="header">
            <div className="icon-circle">⚽</div>
            <h1 className="main-title">Soccer Fixture Alerts</h1>
            <p className="subtitle">Never miss a match from your favorite team or league</p>
          </div>

          {notification && (
            <div className={`notification ${notification.type}`}>
              <span>{notification.type === 'success' ? '✓' : '✕'}</span>
              <span>{notification.message}</span>
            </div>
          )}

          <div className="card">
            <div className="form-group">
              <label className="label icon-label">
                <span>📧</span>
                <span>Email Address</span>
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="your.email@example.com"
                className="input"
              />
            </div>

            <div className="form-group">
              <label className="label">What would you like to follow?</label>
              <div className="button-group">
                <button
                  onClick={() => {
                    setSelectedType('TEAM');
                    setSelectedIds([]);
                    setSearchTerm('');
                  }}
                  className={`type-button ${selectedType === 'TEAM' ? 'active' : ''}`}
                >
                  Specific Team(s)
                </button>
                <button
                  onClick={() => {
                    setSelectedType('LEAGUE');
                    setSelectedIds([]);
                    setSearchTerm('');
                    setTeams([]);
                  }}
                  className={`type-button ${selectedType === 'LEAGUE' ? 'active' : ''}`}
                >
                  Entire League(s)
                </button>
              </div>
            </div>

            {!loading && selectedType === 'LEAGUE' && (
              <div className="form-group">
                <label className="label icon-label">
                  <span>🔍</span>
                  <span>Search Leagues</span>
                </label>
                <input
                  type="text"
                  value={leagueSearchTerm}
                  onChange={(e) => setLeagueSearchTerm(e.target.value)}
                  placeholder="Search by league or country..."
                  className="input"
                />
              </div>
            )}

            {selectedType === 'LEAGUE' && (
              <div className="form-group">
                <label className="label">
                  Select League(s) - Click to select multiple
                  {selectedIds.length > 0 && (
                    <span className="selected-count">{selectedIds.length} selected</span>
                  )}
                </label>
                <div className="select-box">
                  {loading ? (
                    <div className="loading-state">
                      <div className="spinner"></div>
                      <p>Loading leagues...</p>
                    </div>
                  ) : filteredLeagues.length === 0 ? (
                    <div className="loading-state">
                      <p>No leagues found</p>
                    </div>
                  ) : (
                    filteredLeagues.map((league) => (
                      <div
                        key={league.id}
                        onClick={() => toggleSelection(league.id)}
                        className={`select-item ${selectedIds.includes(league.id.toString()) ? 'selected' : ''}`}
                      >
                        <div className="select-item-title">{league.name}</div>
                        <div className="select-item-subtitle">{league.country}</div>
                        {selectedIds.includes(league.id.toString()) && (
                          <div className="selection-badge">✓</div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {selectedType === 'TEAM' && (
              <>
                <div className="form-group">
                  <label className="label icon-label">
                    <span>🔍</span>
                    <span>Search Teams</span>
                  </label>
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search for any team..."
                    className="input"
                  />
                </div>

                {teams.length > 0 && (
                  <div className="form-group">
                    <label className="label">
                      Select Your Team(s) - Click to select multiple
                      {selectedIds.length > 0 && (
                        <span className="selected-count">{selectedIds.length} selected</span>
                      )}
                    </label>
                    <div className="select-box">
                      {filteredTeams.length === 0 ? (
                        <div className="loading-state">
                          <p>{searchTerm ? 'No teams found matching your search' : 'Loading teams...'}</p>
                        </div>
                      ) : (
                        filteredTeams.map((team) => (
                          <div
                            key={team.id}
                            onClick={() => toggleSelection(team.id)}
                            className={`select-item ${selectedIds.includes(team.id.toString()) ? 'selected' : ''}`}
                          >
                            <div className="select-item-title">{team.name}</div>
                            <div className="select-item-subtitle">
                              {team.shortName && `${team.shortName} • `}
                              {team.league?.name || 'Unknown League'}
                            </div>
                            {selectedIds.includes(team.id.toString()) && (
                              <div className="selection-badge">✓</div>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </>
            )}

            <div className="form-group">
              <label className="label icon-label">
                <span>🌍</span>
                <span>Your Timezone</span>
              </label>
              <select
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="input"
              >
                {timezones.map((tz) => (
                  <option key={tz} value={tz}>{tz.replace('_', ' ')}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="label icon-label">
                <span>⏰</span>
                <span>Remind me before kickoff</span>
              </label>
              <select
                value={minutesBefore}
                onChange={(e) => setMinutesBefore(parseInt(e.target.value))}
                className="input"
              >
                <option value={15}>15 minutes before</option>
                <option value={30}>30 minutes before</option>
                <option value={60}>1 hour before</option>
                <option value={120}>2 hours before</option>
                <option value={360}>6 hours before</option>
                <option value={1440}>1 day before</option>
              </select>
            </div>

            <button
              onClick={handleSubscribe}
              disabled={submitting || selectedIds.length === 0 || !email}
              className="submit-button"
            >
              {submitting ? (
                <>
                  <div className="spinner" style={{width: '24px', height: '24px', margin: 0}}></div>
                  Subscribing...
                </>
              ) : (
                <>
                  <span>🔔</span>
                  Subscribe to {selectedIds.length > 0 ? `${selectedIds.length} ` : ''}Notification{selectedIds.length !== 1 ? 's' : ''}
                </>
              )}
            </button>
          </div>

          <div className="footer">
            <p className="footer-text">📧 You'll receive email notifications before matches start</p>
            <p className="footer-small">📱 Mobile app coming soon</p>
          </div>
        </div>
      </div>
    </>
  );
}