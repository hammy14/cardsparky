/**
 * Mobile Profile Component
 * User profile and settings for mobile devices
 * Task 1317: Mobile Components
 */

import { useState } from 'react';
import '../styles/mobile.css';

export default function MobileProfile({ user = {}, onLogout = () => {}, onUpdateProfile = () => {} }) {
  const [isEditing, setIsEditing] = useState(false);
  const [profileData, setProfileData] = useState({
    name: user.name || '',
    email: user.email || '',
    phone: user.phone || '',
    bio: user.bio || '',
    location: user.location || '',
    avatar: user.avatar || ''
  });
  const [isSaving, setIsSaving] = useState(false);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setProfileData(prev => ({ ...prev, [name]: value }));
  };

  const handleSaveProfile = async () => {
    try {
      setIsSaving(true);
      await onUpdateProfile?.(profileData);
      setIsEditing(false);
    } catch (error) {
      console.error('Error saving profile:', error);
    } finally {
      setIsSaving(false);
    }
  };

  const stats = [
    { label: 'Cards Owned', value: user.cardsOwned || 0, icon: '🃏' },
    { label: 'Wishlist Items', value: user.wishlistItems || 0, icon: '❤️' },
    { label: 'Total Value', value: `$${(user.totalValue || 0).toFixed(2)}`, icon: '💰' },
    { label: 'Member Since', value: user.memberSince || 'N/A', icon: '📅' }
  ];

  return (
    <div style={{ paddingBottom: '60px' }}>
      {/* Profile Header */}
      <div className="mobile-card" style={{ marginBottom: '1.5rem', textAlign: 'center' }}>
        {/* Avatar */}
        <div style={{ marginBottom: '1rem' }}>
          <div
            style={{
              width: '80px',
              height: '80px',
              borderRadius: '50%',
              background: 'var(--bg-secondary, #f3f4f6)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '40px',
              margin: '0 auto',
              overflow: 'hidden'
            }}
          >
            {profileData.avatar ? (
              <img src={profileData.avatar} alt={profileData.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              '👤'
            )}
          </div>
        </div>

        {/* Name and Email */}
        {!isEditing && (
          <>
            <h2 style={{ margin: '0.5rem 0', fontSize: '20px' }}>
              {profileData.name || 'User'}
            </h2>
            <p style={{ margin: '0.25rem 0 1rem 0', color: 'var(--text-muted, #6b7280)', fontSize: '14px' }}>
              {profileData.email}
            </p>
            <button
              className="mobile-btn mobile-btn-primary"
              onClick={() => setIsEditing(true)}
              style={{ width: '100%' }}
            >
              ✏️ Edit Profile
            </button>
          </>
        )}
      </div>

      {/* Edit Profile Form */}
      {isEditing && (
        <div className="mobile-card" style={{ marginBottom: '1.5rem' }}>
          <h3 style={{ marginBottom: '1rem' }}>Edit Profile</h3>
          <form className="mobile-form">
            <div className="mobile-form-group">
              <label className="mobile-form-label">Full Name</label>
              <input
                type="text"
                name="name"
                className="mobile-form-input"
                value={profileData.name}
                onChange={handleInputChange}
              />
            </div>

            <div className="mobile-form-group">
              <label className="mobile-form-label">Email</label>
              <input
                type="email"
                name="email"
                className="mobile-form-input"
                value={profileData.email}
                onChange={handleInputChange}
              />
            </div>

            <div className="mobile-form-group">
              <label className="mobile-form-label">Phone</label>
              <input
                type="tel"
                name="phone"
                className="mobile-form-input"
                value={profileData.phone}
                onChange={handleInputChange}
              />
            </div>

            <div className="mobile-form-group">
              <label className="mobile-form-label">Location</label>
              <input
                type="text"
                name="location"
                className="mobile-form-input"
                value={profileData.location}
                onChange={handleInputChange}
              />
            </div>

            <div className="mobile-form-group">
              <label className="mobile-form-label">Bio</label>
              <textarea
                name="bio"
                className="mobile-form-input"
                value={profileData.bio}
                onChange={handleInputChange}
                rows="3"
                placeholder="Tell us about yourself..."
              />
            </div>

            <div className="mobile-form" style={{ gap: '0.75rem' }}>
              <button
                type="button"
                className="mobile-btn mobile-btn-primary"
                onClick={handleSaveProfile}
                disabled={isSaving}
                style={{ opacity: isSaving ? 0.6 : 1 }}
              >
                {isSaving ? '⏳ Saving...' : '✓ Save Changes'}
              </button>
              <button
                type="button"
                className="mobile-btn mobile-btn-secondary"
                onClick={() => setIsEditing(false)}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Stats */}
      <div style={{ marginBottom: '1.5rem' }}>
        <h3 style={{ marginBottom: '1rem' }}>Your Stats</h3>
        <div className="mobile-grid-2">
          {stats.map((stat, idx) => (
            <div key={idx} className="mobile-card" style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '28px', marginBottom: '0.5rem' }}>
                {stat.icon}
              </div>
              <div style={{ fontSize: '18px', fontWeight: 600, marginBottom: '0.25rem' }}>
                {stat.value}
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-muted, #6b7280)' }}>
                {stat.label}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Quick Links */}
      <div style={{ marginBottom: '1.5rem' }}>
        <h3 style={{ marginBottom: '1rem' }}>Quick Links</h3>
        <div className="mobile-form" style={{ gap: '0.5rem' }}>
          {[
            { label: '📋 My Cards', action: 'cards' },
            { label: '❤️ Wishlist', action: 'wishlist' },
            { label: '🛒 Shopping Cart', action: 'cart' },
            { label: '📈 Portfolio', action: 'portfolio' },
            { label: '💬 Support', action: 'support' }
          ].map((link, idx) => (
            <button
              key={idx}
              className="mobile-btn mobile-btn-secondary"
              onClick={() => console.log('Navigate to:', link.action)}
              style={{ justifyContent: 'flex-start' }}
            >
              {link.label}
            </button>
          ))}
        </div>
      </div>

      {/* Account Settings */}
      <div style={{ marginBottom: '1.5rem' }}>
        <h3 style={{ marginBottom: '1rem' }}>Account Settings</h3>
        <div className="mobile-form" style={{ gap: '0.5rem' }}>
          {[
            { label: '🔐 Change Password', action: 'password' },
            { label: '🔔 Notifications', action: 'notifications' },
            { label: '🌙 Dark Mode', action: 'theme' },
            { label: '🗑️ Delete Account', action: 'delete', danger: true }
          ].map((setting, idx) => (
            <button
              key={idx}
              className={`mobile-btn ${setting.danger ? 'mobile-btn-secondary' : 'mobile-btn-secondary'}`}
              onClick={() => console.log('Setting:', setting.action)}
              style={{
                justifyContent: 'flex-start',
                color: setting.danger ? '#ef4444' : 'inherit'
              }}
            >
              {setting.label}
            </button>
          ))}
        </div>
      </div>

      {/* Logout Button */}
      <div className="mobile-form">
        <button
          className="mobile-btn mobile-btn-secondary"
          onClick={onLogout}
          style={{
            color: '#ef4444',
            borderColor: '#ef4444'
          }}
        >
          🚪 Sign Out
        </button>
      </div>

      {/* Footer Info */}
      <div
        style={{
          marginTop: '2rem',
          padding: '1rem',
          background: 'var(--bg-secondary, #f3f4f6)',
          borderRadius: '8px',
          fontSize: '12px',
          color: 'var(--text-muted, #6b7280)',
          textAlign: 'center'
        }}
      >
        <p style={{ margin: '0 0 0.5rem 0' }}>
          CardSparky v1.0.0
        </p>
        <p style={{ margin: 0 }}>
          © 2024 CardSparky. All rights reserved.
        </p>
      </div>
    </div>
  );
}
