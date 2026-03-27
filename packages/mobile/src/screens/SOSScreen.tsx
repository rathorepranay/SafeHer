import React, { useState } from "react";
import {
  View,
  StyleSheet,
  ScrollView,
  Text,
  Alert,
  TextInput,
  FlatList,
} from "react-native";
import {
  colors,
  spacing,
  borderRadius,
  typography,
} from "@safeher/shared/theme";
import { useSOS } from "@context/SOSContext";
import { Button, Card } from "@components";
import { EmergencyContact } from "@safeher/shared";

export default function SOSScreen() {
  const {
    emergencyContacts,
    addEmergencyContact,
    removeEmergencyContact,
    isLoading,
  } = useSOS();
  const [showAddForm, setShowAddForm] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    relationship: "",
  });

  const handleAddContact = () => {
    if (!formData.name.trim() || !formData.phone.trim()) {
      Alert.alert("Error", "Please fill in name and phone number");
      return;
    }

    const contact: EmergencyContact = {
      id: `contact_${Date.now()}`,
      name: formData.name,
      phone: formData.phone,
      relationship: formData.relationship || undefined,
      isPrimary: emergencyContacts.length === 0,
    };

    addEmergencyContact(contact);
    setFormData({ name: "", phone: "", relationship: "" });
    setShowAddForm(false);
    Alert.alert("Success", `${contact.name} added as emergency contact`);
  };

  const handleRemoveContact = (contactId: string) => {
    Alert.alert(
      "Remove Contact",
      "Are you sure you want to remove this emergency contact?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: () => removeEmergencyContact(contactId),
        },
      ],
    );
  };

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <Card variant="info" padding="lg" style={styles.headerCard}>
          <Text style={styles.headerTitle}>🚨 Emergency Contacts</Text>
          <Text style={styles.headerSubtitle}>
            Add trusted contacts who will be notified when you trigger SOS
          </Text>
        </Card>

        {/* Emergency Contacts List */}
        <Card variant="default" padding="lg" style={styles.contactsCard}>
          <Text style={styles.sectionTitle}>Saved Contacts</Text>

          {emergencyContacts.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyStateIcon}>📭</Text>
              <Text style={styles.emptyStateText}>
                No emergency contacts yet. Add one to get started.
              </Text>
            </View>
          ) : (
            <FlatList
              scrollEnabled={false}
              data={emergencyContacts}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <View style={styles.contactItem}>
                  <View style={styles.contactInfo}>
                    <Text style={styles.contactName}>
                      {item.name} {item.isPrimary ? "⭐" : ""}
                    </Text>
                    <Text style={styles.contactPhone}>{item.phone}</Text>
                    {item.relationship && (
                      <Text style={styles.contactRelationship}>
                        {item.relationship}
                      </Text>
                    )}
                  </View>
                  <Button
                    onPress={() => handleRemoveContact(item.id)}
                    title="Remove"
                    variant="danger"
                    size="sm"
                  />
                </View>
              )}
            />
          )}
        </Card>

        {/* Add Contact Form */}
        {showAddForm && (
          <Card variant="outlined" padding="lg" style={styles.formCard}>
            <Text style={styles.formTitle}>Add Emergency Contact</Text>

            <TextInput
              style={styles.input}
              placeholder="Full Name"
              placeholderTextColor={colors.textSecondary}
              value={formData.name}
              onChangeText={(text) => setFormData({ ...formData, name: text })}
            />

            <TextInput
              style={styles.input}
              placeholder="Phone Number"
              placeholderTextColor={colors.textSecondary}
              value={formData.phone}
              keyboardType="phone-pad"
              onChangeText={(text) => setFormData({ ...formData, phone: text })}
            />

            <TextInput
              style={styles.input}
              placeholder="Relationship (optional)"
              placeholderTextColor={colors.textSecondary}
              value={formData.relationship}
              onChangeText={(text) =>
                setFormData({ ...formData, relationship: text })
              }
            />

            <View style={styles.formButtons}>
              <Button
                onPress={() => setShowAddForm(false)}
                title="Cancel"
                variant="secondary"
                size="md"
                style={{ flex: 1, marginRight: spacing.md }}
              />
              <Button
                onPress={handleAddContact}
                title="Add Contact"
                variant="primary"
                size="md"
                style={{ flex: 1 }}
                loading={isLoading}
              />
            </View>
          </Card>
        )}

        {/* Add Contact Button */}
        {!showAddForm && (
          <Button
            onPress={() => setShowAddForm(true)}
            title="+ Add Emergency Contact"
            variant="primary"
            size="lg"
            fullWidth
            style={styles.addButton}
          />
        )}

        {/* Information Card */}
        <Card variant="default" padding="lg" style={styles.infoCard}>
          <Text style={styles.infoTitle}>💡 How SOS Works</Text>
          <Text style={styles.infoText}>
            1. Add at least one emergency contact{"\n"}
            2. In case of emergency, press the SOS button on the main screen
            {"\n"}
            3. Your location and incident details will be sent to all contacts
            {"\n"}
            4. Contacts will receive notifications with your location{"\n"}
            5. Press "Cancel SOS" when the emergency is over
          </Text>
        </Card>

        {/* Warning */}
        <Card variant="outlined" padding="lg" style={styles.warningCard}>
          <Text style={styles.warningTitle}>⚠️ Important</Text>
          <Text style={styles.warningText}>
            • Keep emergency contacts updated with correct phone numbers{"\n"}•
            Test SOS with contacts before actual emergency{"\n"}• Ensure
            location services are enabled{"\n"}• In immediate danger, call local
            police (100 in India)
          </Text>
        </Card>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    padding: spacing.lg,
  },
  headerCard: {
    marginBottom: spacing.lg,
  },
  headerTitle: {
    fontSize: typography.titleLarge.fontSize,
    fontWeight: typography.titleLarge.fontWeight,
    color: colors.onInformationContainer,
    marginBottom: spacing.sm,
  },
  headerSubtitle: {
    fontSize: typography.bodySmall.fontSize,
    color: colors.infoDark,
    lineHeight: 18,
  },
  contactsCard: {
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    fontSize: typography.titleMedium.fontSize,
    fontWeight: "600",
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  emptyState: {
    alignItems: "center",
    paddingVertical: spacing.xl,
  },
  emptyStateIcon: {
    fontSize: 48,
    marginBottom: spacing.md,
  },
  emptyStateText: {
    fontSize: typography.bodySmall.fontSize,
    color: colors.textSecondary,
    textAlign: "center",
  },
  contactItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.outline,
  },
  contactInfo: {
    flex: 1,
    marginRight: spacing.md,
  },
  contactName: {
    fontSize: typography.bodyLarge.fontSize,
    fontWeight: "600",
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  contactPhone: {
    fontSize: typography.bodySmall.fontSize,
    color: colors.primary,
    marginBottom: spacing.xs,
  },
  contactRelationship: {
    fontSize: 12,
    color: colors.textSecondary,
    fontStyle: "italic",
  },
  formCard: {
    marginBottom: spacing.lg,
  },
  formTitle: {
    fontSize: typography.titleMedium.fontSize,
    fontWeight: "600",
    color: colors.textPrimary,
    marginBottom: spacing.lg,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.outline,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
    fontSize: typography.bodyMedium.fontSize,
    color: colors.textPrimary,
    backgroundColor: colors.surface,
  },
  formButtons: {
    flexDirection: "row",
    marginTop: spacing.lg,
  },
  addButton: {
    marginBottom: spacing.lg,
  },
  infoCard: {
    marginBottom: spacing.lg,
    backgroundColor: colors.primaryContainer,
  },
  infoTitle: {
    fontSize: typography.labelLarge.fontSize,
    fontWeight: "600",
    color: colors.primary,
    marginBottom: spacing.md,
  },
  infoText: {
    fontSize: 12,
    lineHeight: 18,
    color: colors.primary,
  },
  warningCard: {
    marginBottom: spacing.xxxl,
    borderColor: colors.error,
    borderWidth: 1.5,
  },
  warningTitle: {
    fontSize: typography.labelLarge.fontSize,
    fontWeight: "600",
    color: colors.error,
    marginBottom: spacing.md,
  },
  warningText: {
    fontSize: 12,
    lineHeight: 18,
    color: colors.errorDark,
  },
});
