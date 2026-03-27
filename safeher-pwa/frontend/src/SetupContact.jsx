import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "./Auth.css";

const SetupContact = () => {
  const [contacts, setContacts] = useState([]);
  const [contactName, setContactName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const navigate = useNavigate();

  // Load existing contacts on mount
  useEffect(() => {
    const saved = localStorage.getItem("emergencyContacts");
    if (saved) {
      setContacts(JSON.parse(saved));
    }
  }, []);

  const validateEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const handleAddContact = (e) => {
    e.preventDefault();

    if (!contactName || !contactEmail) {
      alert("Please fill in all fields");
      return;
    }

    if (contacts.length >= 3) {
      alert("Maximum 3 contacts allowed");
      return;
    }

    // Email validation
    if (!validateEmail(contactEmail)) {
      alert("Please enter a valid email address");
      return;
    }

    const newContact = {
      id: `contact_${Date.now()}`,
      name: contactName,
      email: contactEmail,
    };

    const updatedContacts = [...contacts, newContact];
    setContacts(updatedContacts);
    localStorage.setItem("emergencyContacts", JSON.stringify(updatedContacts));

    setContactName("");
    setContactEmail("");
  };

  const handleRemoveContact = (id) => {
    const updatedContacts = contacts.filter((c) => c.id !== id);
    setContacts(updatedContacts);
    localStorage.setItem("emergencyContacts", JSON.stringify(updatedContacts));
  };

  const handleContinue = () => {
    if (contacts.length === 0) {
      alert("Please add at least 1 contact");
      return;
    }
    navigate("/");
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h2>🆘 Emergency Contacts</h2>
        <p
          style={{
            textAlign: "center",
            fontSize: "14px",
            marginBottom: "20px",
            color: "#aaa",
          }}
        >
          Add up to 3 trusted contacts who will receive SOS alerts via email.
        </p>

        {/* Add Contact Form */}
        <form className="auth-form" onSubmit={handleAddContact}>
          <div className="input-group">
            <label htmlFor="contactName">Contact Name</label>
            <input
              type="text"
              id="contactName"
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              placeholder="e.g., Mom, Sister, Friend"
            />
          </div>
          <div className="input-group">
            <label htmlFor="contactEmail">Email Address</label>
            <input
              type="email"
              id="contactEmail"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              placeholder="contact@example.com"
            />
          </div>
          <button
            type="submit"
            disabled={contacts.length >= 3}
            className="auth-button"
            style={{
              opacity: contacts.length >= 3 ? 0.5 : 1,
              cursor: contacts.length >= 3 ? "not-allowed" : "pointer",
            }}
          >
            + Add Contact ({contacts.length}/3)
          </button>
        </form>

        {/* Info Box */}
        <div
          style={{
            backgroundColor: "#dbeafe",
            border: "1px solid #93c5fd",
            color: "#1e40af",
            padding: "12px",
            borderRadius: "6px",
            fontSize: "13px",
            marginTop: "15px",
          }}
        >
          <strong>ℹ️ How it works:</strong>
          <ul
            style={{ marginTop: "8px", marginBottom: 0, paddingLeft: "20px" }}
          >
            <li>When you trigger SOS, contacts receive alert emails</li>
            <li>You receive instant Telegram notifications</li>
            <li>All alerts include your location on Google Maps</li>
          </ul>
        </div>

        {/* Contacts List */}
        {contacts.length > 0 && (
          <div style={{ marginTop: "20px" }}>
            <h3
              style={{ fontSize: "14px", color: "#888", marginBottom: "10px" }}
            >
              📧 Saved Contacts
            </h3>
            {contacts.map((contact) => (
              <div
                key={contact.id}
                style={{
                  padding: "12px",
                  backgroundColor: "#f9fafb",
                  borderRadius: "6px",
                  marginBottom: "8px",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  border: "1px solid #e5e7eb",
                }}
              >
                <div>
                  <div
                    style={{
                      fontWeight: "bold",
                      fontSize: "13px",
                      color: "#111",
                    }}
                  >
                    {contact.name}
                  </div>
                  <div style={{ fontSize: "12px", color: "#666" }}>
                    {contact.email}
                  </div>
                </div>
                <button
                  onClick={() => handleRemoveContact(contact.id)}
                  style={{
                    backgroundColor: "#ef4444",
                    color: "white",
                    border: "none",
                    borderRadius: "4px",
                    padding: "6px 10px",
                    cursor: "pointer",
                    fontSize: "12px",
                    fontWeight: "bold",
                  }}
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Continue Button */}
        <button
          onClick={handleContinue}
          className="auth-button"
          style={{ marginTop: "20px", backgroundColor: "#10b981" }}
        >
          Continue to Map ({contacts.length} contact
          {contacts.length !== 1 ? "s" : ""})
        </button>

        <div className="auth-link" style={{ marginTop: "16px" }}>
          <button
            onClick={() => navigate("/")}
            style={{
              background: "transparent",
              border: "none",
              color: "#888",
              cursor: "pointer",
              textDecoration: "underline",
            }}
          >
            Skip for now
          </button>
        </div>
      </div>
    </div>
  );
};

export default SetupContact;
