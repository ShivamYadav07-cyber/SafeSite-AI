

import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  ShieldCheck,
  ShieldAlert,
  Search,
  Award,
  Calendar,
  User,
  Building2
} from "lucide-react";

import api from "../../services/api";
import "./VerifyCertificate.css";

function VerifyCertificate() {
  const [searchParams] = useSearchParams();

  const [certificateNumber, setCertificateNumber] = useState(
    searchParams.get("number") || ""
  );

  const [certificate, setCertificate] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleVerify = async (e) => {
    e.preventDefault();

    if (!certificateNumber.trim()) {
      setError("Please enter certificate number");
      return;
    }

    try {
      setLoading(true);
      setError("");
      setCertificate(null);

      const response = await api.get(
        `/trainings/verify/${encodeURIComponent(
          certificateNumber.trim()
        )}`
      );

      if (response.data.success && response.data.certificate) {
        setCertificate({
          ...response.data.certificate,
          verified: response.data.verified
        });
      } else {
        setError(response.data.message || "Certificate not found");
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Certificate verification failed"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="verify-page">
      <div className="verify-container">

        <div className="verify-header">
          <div className="verify-logo">
            <ShieldCheck size={35} />
          </div>

          <h1>SiteSafe AI</h1>
          <p>Certificate Verification Portal</p>
        </div>

        <div className="verify-card">

          <div className="verify-title">
            <h2>Verify Safety Certificate</h2>
            <p>
              Enter your certificate number to check its authenticity.
            </p>
          </div>

          <form onSubmit={handleVerify}>
            <label>Certificate Number</label>

            <div className="verify-input-group">
              <input
                type="text"
                placeholder="SSA-2026-XXXXXXXXXXXX"
                value={certificateNumber}
                onChange={(e) =>
                  setCertificateNumber(e.target.value.toUpperCase())
                }
              />

              <button type="submit" disabled={loading}>
                <Search size={18} />
                {loading ? "Verifying..." : "Verify"}
              </button>
            </div>
          </form>

          {error && (
            <div className="verify-error">
              <ShieldAlert size={22} />
              <span>{error}</span>
            </div>
          )}

          {certificate && (
            <div className="verification-result">

              <div
                className={
                  certificate.verified
                    ? "verification-status valid"
                    : "verification-status expired"
                }
              >
                {certificate.verified ? (
                  <ShieldCheck size={42} />
                ) : (
                  <ShieldAlert size={42} />
                )}

                <div>
                  <h3>
                    {certificate.verified
                      ? "Certificate Verified"
                      : "Certificate Expired"}
                  </h3>

                  <p>
                    {certificate.verified
                      ? "This certificate exists in SiteSafe AI records."
                      : "This certificate exists, but its validity period has ended."}
                  </p>
                </div>
              </div>

              <h3 className="certificate-details-title">
                Certificate Details
              </h3>

              <div className="certificate-detail">
                <Award size={19} />
                <div>
                  <span>Certificate Number</span>
                  <strong>{certificate.certificateNumber}</strong>
                </div>
              </div>

              <div className="certificate-detail">
                <User size={19} />
                <div>
                  <span>Worker Name</span>
                  <strong>{certificate.workerName}</strong>
                </div>
              </div>

              <div className="certificate-detail">
                <ShieldCheck size={19} />
                <div>
                  <span>Training Name</span>
                  <strong>{certificate.trainingName}</strong>
                </div>
              </div>

              <div className="certificate-detail">
                <User size={19} />
                <div>
                  <span>Trainer Name</span>
                  <strong>{certificate.trainerName}</strong>
                </div>
              </div>

              <div className="certificate-detail">
                <Calendar size={19} />
                <div>
                  <span>Training Date</span>
                  <strong>
                    {certificate.trainingDate
                      ? new Date(certificate.trainingDate).toLocaleDateString()
                      : "N/A"}
                  </strong>
                </div>
              </div>

              <div className="certificate-detail">
                <Calendar size={19} />
                <div>
                  <span>Issue Date</span>
                  <strong>
                    {certificate.certificateIssueDate
                      ? new Date(
                          certificate.certificateIssueDate
                        ).toLocaleDateString()
                      : "N/A"}
                  </strong>
                </div>
              </div>

              <div className="certificate-detail">
                <Calendar size={19} />
                <div>
                  <span>Expiry Date</span>
                  <strong>
                    {certificate.certificateExpiryDate
                      ? new Date(
                          certificate.certificateExpiryDate
                        ).toLocaleDateString()
                      : "No Expiry"}
                  </strong>
                </div>
              </div>

              <div className="certificate-detail">
                <Building2 size={19} />
                <div>
                  <span>Site</span>
                  <strong>{certificate.siteName}</strong>
                </div>
              </div>

              <div className="certificate-detail">
                <ShieldCheck size={19} />
                <div>
                  <span>Certificate Status</span>
                  <strong>{certificate.certificateStatus}</strong>
                </div>
              </div>

            </div>
          )}
        </div>

        <p className="verify-footer">
          SiteSafe AI | Construction Safety Management Platform
        </p>

      </div>
    </div>
  );
}

export default VerifyCertificate;
