/**
 * Verification Step 1 - Identity
 * Task 1200: Collect and verify seller identity information
 */

import { useState } from 'react';

export default function VerificationStep1({ sellerId, onComplete }) {
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    dateOfBirth: '',
    governmentIdType: 'passport',
    governmentIdNumber: '',
    governmentIdDocumentUrl: ''
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [fileUpload, setFileUpload] = useState(null);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value
    }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setFileUpload(file);
      // In a real app, upload to cloud storage
      setFormData((prev) => ({
        ...prev,
        governmentIdDocumentUrl: file.name
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    // Validate required fields
    if (!formData.firstName || !formData.lastName || !formData.email || !formData.dateOfBirth) {
      setError('Please fill in all required fields');
      return;
    }

    if (!formData.governmentIdNumber) {
      setError('Government ID number is required');
      return;
    }

    try {
      setLoading(true);
      onComplete(formData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="verification-step step-1">
      <div className="step-header">
        <h2>Step 1: Identity Verification</h2>
        <p>Verify your identity with government-issued ID</p>
      </div>

      <form onSubmit={handleSubmit} className="verification-form">
        {error && <div className="form-error">{error}</div>}

        <div className="form-section">
          <h3>Personal Information</h3>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="firstName">First Name *</label>
              <input
                type="text"
                id="firstName"
                name="firstName"
                value={formData.firstName}
                onChange={handleInputChange}
                placeholder="John"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="lastName">Last Name *</label>
              <input
                type="text"
                id="lastName"
                name="lastName"
                value={formData.lastName}
                onChange={handleInputChange}
                placeholder="Doe"
                required
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="email">Email Address *</label>
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                placeholder="john@example.com"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="phone">Phone Number</label>
              <input
                type="tel"
                id="phone"
                name="phone"
                value={formData.phone}
                onChange={handleInputChange}
                placeholder="+1 (555) 123-4567"
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="dateOfBirth">Date of Birth *</label>
            <input
              type="date"
              id="dateOfBirth"
              name="dateOfBirth"
              value={formData.dateOfBirth}
              onChange={handleInputChange}
              required
            />
          </div>
        </div>

        <div className="form-section">
          <h3>Government ID</h3>

          <div className="form-group">
            <label htmlFor="governmentIdType">ID Type *</label>
            <select
              id="governmentIdType"
              name="governmentIdType"
              value={formData.governmentIdType}
              onChange={handleInputChange}
            >
              <option value="passport">Passport</option>
              <option value="drivers_license">Driver's License</option>
              <option value="national_id">National ID</option>
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="governmentIdNumber">ID Number *</label>
            <input
              type="text"
              id="governmentIdNumber"
              name="governmentIdNumber"
              value={formData.governmentIdNumber}
              onChange={handleInputChange}
              placeholder="Enter your ID number"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="idDocument">Upload ID Document *</label>
            <div className="file-upload">
              <input
                type="file"
                id="idDocument"
                onChange={handleFileChange}
                accept="image/*,.pdf"
                required
              />
              <div className="file-upload-hint">
                Upload a clear photo or scan of your ID (JPG, PNG, or PDF)
              </div>
              {fileUpload && <div className="file-name">✓ {fileUpload.name}</div>}
            </div>
          </div>
        </div>

        <div className="form-info">
          <p>
            ℹ️ Your personal information is encrypted and securely stored. We never share your
            data with third parties.
          </p>
        </div>

        <button type="submit" className="btn-primary" disabled={loading}>
          {loading ? 'Verifying...' : 'Continue to Address'}
        </button>
      </form>
    </div>
  );
}
