import React, { useState } from "react";
import { useSOSContext } from "../hooks/useSOS";

export function SOSModal({ location, isOpen, onClose }) {
  const {
    emergencyContacts,
    activeSOSAlert,
    sosLoading,
    sosError,
    addEmergencyContact,
    removeEmergencyContact,
    triggerSOS,
    resolveSOS,
  } = useSOSContext();

  const [newContactName, setNewContactName] = useState("");
  const [newContactPhone, setNewContactPhone] = useState("");
  const [incidentType, setIncidentType] = useState("other");
  const [customMessage, setCustomMessage] = useState("Help needed immediately");
  const [tab, setTab] = useState("contacts"); // 'contacts' or 'trigger'

  const handleAddContact = async (e) => {
    e.preventDefault();
    if (!newContactName || !newContactPhone) {
      alert("Please fill in all fields");
      return;
    }

    try {
      await addEmergencyContact({
        id: `contact_${Date.now()}`,
        name: newContactName,
        phone: newContactPhone,
      });
      setNewContactName("");
      setNewContactPhone("");
    } catch (error) {
      alert(`Failed to add contact: ${error.message}`);
    }
  };

  const handleRemoveContact = async (contactId) => {
    if (window.confirm("Remove this contact?")) {
      try {
        await removeEmergencyContact(contactId);
      } catch (error) {
        alert(`Failed to remove contact: ${error.message}`);
      }
    }
  };

  const handleTriggerSOS = async (e) => {
    e.preventDefault();
    if (emergencyContacts.length === 0) {
      alert("Please add at least one emergency contact");
      return;
    }

    if (
      !window.confirm(
        "⚠️ Trigger SOS? This will send alerts to all emergency contacts.",
      )
    ) {
      return;
    }

    try {
      const alert = await triggerSOS(location, incidentType, customMessage);
      alert(
        `SOS triggered! ${alert.smsSent} SMS sent, ${alert.smsFailed} failed.`,
      );
    } catch (error) {
      alert(`Failed to trigger SOS: ${error.message}`);
    }
  };

  const handleResolveSOS = async () => {
    if (!activeSOSAlert) return;

    if (window.confirm("Resolve SOS alert?")) {
      try {
        await resolveSOS(activeSOSAlert.id);
        alert("SOS alert resolved");
      } catch (error) {
        alert(`Failed to resolve SOS: ${error.message}`);
      }
    }
  };

  if (!isOpen) return null;

  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: "rgba(0, 0, 0, 0.6)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 2000,
      }}
      onClick={onClose}
    >
      <div
        style={{
          backgroundColor: "white",
          borderRadius: "12px",
          boxShadow: "0 20px 60px rgba(0, 0, 0, 0.3)",
          maxWidth: "500px",
          width: "90%",
          maxHeight: "80vh",
          overflow: "auto",
          fontFamily: "sans-serif",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            backgroundColor: "#dc2626",
            color: "white",
            padding: "20px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <h2 style={{ margin: 0, fontSize: "20px" }}>🆘 Emergency SOS</h2>
          <button
            onClick={onClose}
            style={{
              backgroundColor: "transparent",
              border: "none",
              color: "white",
              fontSize: "24px",
              cursor: "pointer",
              padding: 0,
              width: "32px",
              height: "32px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            ✕
          </button>
        </div>

        {/* Tabs */}
        <div
          style={{
            display: "flex",
            borderBottom: "1px solid #e5e7eb",
            backgroundColor: "#f9fafb",
          }}
        >
          <button
            onClick={() => setTab("contacts")}
            style={{
              flex: 1,
              padding: "12px",
              backgroundColor: tab === "contacts" ? "white" : "transparent",
              border: "none",
              borderBottom: tab === "contacts" ? "3px solid #dc2626" : "none",
              cursor: "pointer",
              fontWeight: tab === "contacts" ? "bold" : "normal",
              color: tab === "contacts" ? "#dc2626" : "#6b7280",
            }}
          >
            👥 Contacts ({emergencyContacts.length})
          </button>
          <button
            onClick={() => setTab("trigger")}
            style={{
              flex: 1,
              padding: "12px",
              backgroundColor: tab === "trigger" ? "white" : "transparent",
              border: "none",
              borderBottom: tab === "trigger" ? "3px solid #dc2626" : "none",
              cursor: "pointer",
              fontWeight: tab === "trigger" ? "bold" : "normal",
              color: tab === "trigger" ? "#dc2626" : "#6b7280",
            }}
          >
            🚨 Trigger SOS
          </button>
        </div>

        {/* Content */}
        <div style={{ padding: "20px" }}>
          {/* Error */}
          {sosError && (
            <div
              style={{
                backgroundColor: "#fee2e2",
                color: "#dc2626",
                padding: "12px",
                borderRadius: "6px",
                marginBottom: "15px",
                fontSize: "14px",
                border: "1px solid #fecaca",
              }}
            >
              {sosError}
            </div>
          )}

          {/* Active SOS Alert */}
          {activeSOSAlert && (
            <div
              style={{
                backgroundColor: "#fecaca",
                color: "#7f1d1d",
                padding: "12px",
                borderRadius: "6px",
                marginBottom: "15px",
                border: "2px solid #dc2626",
              }}
            >
              <div style={{ fontWeight: "bold", marginBottom: "8px" }}>
                ⚠️ SOS ALERT ACTIVE
              </div>
              <div style={{ fontSize: "13px", marginBottom: "8px" }}>
                Status: <strong>{activeSOSAlert.status}</strong>
              </div>
              <div style={{ fontSize: "13px", marginBottom: "8px" }}>
                SMS Sent: {activeSOSAlert.smsSent} | Failed:{" "}
                {activeSOSAlert.smsFailed}
              </div>
              <button
                onClick={handleResolveSOS}
                disabled={sosLoading}
                style={{
                  width: "100%",
                  padding: "8px",
                  backgroundColor: "#dc2626",
                  color: "white",
                  border: "none",
                  borderRadius: "4px",
                  cursor: sosLoading ? "not-allowed" : "pointer",
                  fontWeight: "bold",
                  opacity: sosLoading ? 0.7 : 1,
                }}
              >
                {sosLoading ? "Resolving..." : "Resolve SOS"}
              </button>
            </div>
          )}

          {/* Contacts Tab */}
          {tab === "contacts" && (
            <div>
              {/* Add Contact Form */}
              <form
                onSubmit={handleAddContact}
                style={{
                  marginBottom: "20px",
                  padding: "15px",
                  backgroundColor: "#f3f4f6",
                  borderRadius: "8px",
                  border: "1px solid #d1d5db",
                }}
              >
                <h3
                  style={{
                    margin: "0 0 12px 0",
                    fontSize: "14px",
                    color: "#374151",
                  }}
                >
                  Add Emergency Contact
                </h3>
                <div style={{ marginBottom: "10px" }}>
                  <input
                    type="text"
                    placeholder="Contact name (e.g., Mom)"
                    value={newContactName}
                    onChange={(e) => setNewContactName(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px",
                      border: "1px solid #d1d5db",
                      borderRadius: "4px",
                      fontSize: "14px",
                      boxSizing: "border-box",
                    }}
                  />
                </div>
                <div style={{ marginBottom: "10px" }}>
                  <input
                    type="tel"
                    placeholder="Phone (+91XXXXXXXXXX)"
                    value={newContactPhone}
                    onChange={(e) => setNewContactPhone(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px",
                      border: "1px solid #d1d5db",
                      borderRadius: "4px",
                      fontSize: "14px",
                      boxSizing: "border-box",
                    }}
                  />
                </div>
                <button
                  type="submit"
                  style={{
                    width: "100%",
                    padding: "8px",
                    backgroundColor: "#10b981",
                    color: "white",
                    border: "none",
                    borderRadius: "4px",
                    cursor: "pointer",
                    fontWeight: "bold",
                    fontSize: "14px",
                  }}
                >
                  + Add Contact
                </button>
              </form>

              {/* Contacts List */}
              {emergencyContacts.length === 0 ? (
                <div
                  style={{
                    padding: "20px",
                    textAlign: "center",
                    color: "#9ca3af",
                    fontSize: "14px",
                  }}
                >
                  No emergency contacts. Add at least one to enable SOS.
                </div>
              ) : (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "10px",
                  }}
                >
                  {emergencyContacts.map((contact) => (
                    <div
                      key={contact.id}
                      style={{
                        padding: "12px",
                        backgroundColor: "#f9fafb",
                        borderRadius: "6px",
                        border: "1px solid #e5e7eb",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: "bold", fontSize: "14px" }}>
                          {contact.name}
                        </div>
                        <div style={{ fontSize: "13px", color: "#6b7280" }}>
                          {contact.phone}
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
            </div>
          )}

          {/* Trigger SOS Tab */}
          {tab === "trigger" && (
            <form onSubmit={handleTriggerSOS}>
              <h3
                style={{
                  margin: "0 0 15px 0",
                  fontSize: "14px",
                  color: "#374151",
                }}
              >
                Trigger Emergency Alert
              </h3>

              {/* Location */}
              <div style={{ marginBottom: "15px" }}>
                <label
                  style={{
                    display: "block",
                    marginBottom: "5px",
                    fontWeight: "bold",
                    fontSize: "13px",
                  }}
                >
                  📍 Location
                </label>
                <div
                  style={{
                    padding: "10px",
                    backgroundColor: "#f3f4f6",
                    borderRadius: "4px",
                    fontSize: "13px",
                    color: "#4b5563",
                  }}
                >
                  {location
                    ? `${location.lat.toFixed(4)}, ${location.lng.toFixed(4)}`
                    : "No location available"}
                </div>
              </div>

              {/* Incident Type */}
              <div style={{ marginBottom: "15px" }}>
                <label
                  style={{
                    display: "block",
                    marginBottom: "5px",
                    fontWeight: "bold",
                    fontSize: "13px",
                  }}
                >
                  📋 Incident Type
                </label>
                <select
                  value={incidentType}
                  onChange={(e) => setIncidentType(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "8px",
                    border: "1px solid #d1d5db",
                    borderRadius: "4px",
                    fontSize: "14px",
                    boxSizing: "border-box",
                  }}
                >
                  <option value="harassment">Harassment</option>
                  <option value="accident">Accident</option>
                  <option value="suspicious_activity">
                    Suspicious Activity
                  </option>
                  <option value="other">Other Emergency</option>
                </select>
              </div>

              {/* Custom Message */}
              <div style={{ marginBottom: "15px" }}>
                <label
                  style={{
                    display: "block",
                    marginBottom: "5px",
                    fontWeight: "bold",
                    fontSize: "13px",
                  }}
                >
                  💬 Message
                </label>
                <textarea
                  value={customMessage}
                  onChange={(e) => setCustomMessage(e.target.value)}
                  maxLength={160}
                  rows={3}
                  style={{
                    width: "100%",
                    padding: "8px",
                    border: "1px solid #d1d5db",
                    borderRadius: "4px",
                    fontSize: "13px",
                    fontFamily: "sans-serif",
                    boxSizing: "border-box",
                    resize: "none",
                  }}
                />
                <div
                  style={{
                    fontSize: "11px",
                    color: "#9ca3af",
                    marginTop: "4px",
                  }}
                >
                  {customMessage.length}/160 characters
                </div>
              </div>

              {/* Contacts Summary */}
              <div
                style={{
                  padding: "12px",
                  backgroundColor: "#dbeafe",
                  borderRadius: "6px",
                  marginBottom: "15px",
                  fontSize: "13px",
                  color: "#1e40af",
                  border: "1px solid #93c5fd",
                }}
              >
                <strong>
                  ℹ️ Alert will be sent to {emergencyContacts.length} contact(s)
                  via SMS
                </strong>
              </div>

              {/* Trigger Button */}
              <button
                type="submit"
                disabled={
                  sosLoading || emergencyContacts.length === 0 || !location
                }
                style={{
                  width: "100%",
                  padding: "12px",
                  backgroundColor: "#dc2626",
                  color: "white",
                  border: "none",
                  borderRadius: "6px",
                  fontWeight: "bold",
                  fontSize: "15px",
                  cursor:
                    sosLoading || emergencyContacts.length === 0 || !location
                      ? "not-allowed"
                      : "pointer",
                  opacity:
                    sosLoading || emergencyContacts.length === 0 || !location
                      ? 0.6
                      : 1,
                }}
              >
                {sosLoading ? "⏳ Sending..." : "🆘 TRIGGER SOS"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
