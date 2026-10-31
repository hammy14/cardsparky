/**
 * Verification Step 2 - Address
 * Task 1200: Collect and verify seller address information
 */

import { useState } from 'react';

export default function VerificationStep2({ sellerId, onComplete }) {
  const [formData, setFormData] = useState({
    streetAddress: '',
    city: '',
    stateProvince: '',
    postalCode: '',
    country: 'US',
    addressType: 'residential',
    addressProofDocumentUrl: ''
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
      setFormData((prev) => ({
        ...prev,
        addressProofDocumentUrl: file.name
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    // Validate required fields
    if (
      !formData.streetAddress ||
      !formData.city ||
      !formData.stateProvince ||
      !formData.postalCode ||
      !formData.country
    ) {
      setError('Please fill in all required fields');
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
    <div className="verification-step step-2">
      <div className="step-header">
        <h2>Step 2: Address Verification</h2>
        <p>Verify your business or residential address</p>
      </div>

      <form onSubmit={handleSubmit} className="verification-form">
        {error && <div className="form-error">{error}</div>}

        <div className="form-section">
          <h3>Address Information</h3>

          <div className="form-group">
            <label htmlFor="streetAddress">Street Address *</label>
            <input
              type="text"
              id="streetAddress"
              name="streetAddress"
              value={formData.streetAddress}
              onChange={handleInputChange}
              placeholder="123 Main Street"
              required
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="city">City *</label>
              <input
                type="text"
                id="city"
                name="city"
                value={formData.city}
                onChange={handleInputChange}
                placeholder="New York"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="stateProvince">State/Province *</label>
              <input
                type="text"
                id="stateProvince"
                name="stateProvince"
                value={formData.stateProvince}
                onChange={handleInputChange}
                placeholder="NY"
                required
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="postalCode">Postal Code *</label>
              <input
                type="text"
                id="postalCode"
                name="postalCode"
                value={formData.postalCode}
                onChange={handleInputChange}
                placeholder="10001"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="country">Country *</label>
              <select
                id="country"
                name="country"
                value={formData.country}
                onChange={handleInputChange}
                required
              >
                <option value="US">United States</option>
                <option value="CA">Canada</option>
                <option value="GB">United Kingdom</option>
                <option value="AU">Australia</option>
                <option value="OTHER">Other</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="addressType">Address Type *</label>
            <div className="radio-group">
              <label>
                <input
                  type="radio"
                  name="addressType"
                  value="residential"
                  checked={formData.addressType === 'residential'}
                  onChange={handleInputChange}
                />
                Residential
              </label>
              <label>
                <input
                  type="radio"
                  name="addressType"
                  value="business"
                  checked={formData.addressType === 'business'}
                  onChange={handleInputChange}
                />
                Business
              </label>
            </div>
          </div>
        </div>

        <div className="form-section">
          <h3>Address Proof</h3>
          <p>Upload a recent utility bill, lease agreement, or government document showing your address</p>

          <div className="form-group">
            <label htmlFor="addressProof">Upload Address Proof *</label>
            <div className="file-upload">
              <input
                type="file"
                id="addressProof"
                onChange={handleFileChange}
                accept="image/*,.pdf"
                required
              />
              <div className="file-upload-hint">
                Upload a document dated within the last 3 months (JPG, PNG, or PDF)
              </div>
              {fileUpload && <div className="file-name">✓ {fileUpload.name}</div>}
            </div>
          </div>
        </div>

        <div className="form-info">
          <p>
            ℹ️ We verify your address to ensure seller legitimacy and prevent fraud. Your address
            will not be publicly displayed.
          </p>
        </div>

        <button type="submit" className="btn-primary" disabled={loading}>
          {loading ? 'Verifying...' : 'Continue to Payment'}
        </button>
      </form>
    </div>
  );
}
