import React, { PropsWithChildren, ErrorInfo } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from "react-native";
import { colors, spacing, borderRadius } from "@safeher/shared/theme";

interface Props extends PropsWithChildren {}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
    };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("ErrorBoundary caught error:", error, errorInfo);
    this.setState({
      error,
      errorInfo,
    });
  }

  handleReset = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
    });
  };

  render() {
    if (this.state.hasError) {
      return (
        <View style={styles.container}>
          <ScrollView contentContainerStyle={styles.scrollContent}>
            <View style={styles.content}>
              <Text style={styles.title}>Something Went Wrong</Text>
              <Text style={styles.subtitle}>
                An unexpected error occurred. Please try again.
              </Text>

              <View style={styles.errorBox}>
                <Text style={styles.errorLabel}>Error Details:</Text>
                <Text style={styles.errorMessage}>
                  {this.state.error?.message || "Unknown error"}
                </Text>

                {__DEV__ && this.state.errorInfo && (
                  <Text style={styles.debugInfo}>
                    {this.state.errorInfo.componentStack}
                  </Text>
                )}
              </View>

              <TouchableOpacity
                style={styles.retryButton}
                onPress={this.handleReset}
              >
                <Text style={styles.retryButtonText}>Try Again</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      );
    }

    return this.props.children;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    padding: spacing.lg,
  },
  content: {
    alignItems: "center",
  },
  title: {
    fontSize: 24,
    fontWeight: "700",
    color: colors.error,
    marginBottom: spacing.md,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 16,
    color: colors.textSecondary,
    marginBottom: spacing.lg,
    textAlign: "center",
  },
  errorBox: {
    width: "100%",
    padding: spacing.md,
    backgroundColor: colors.errorContainer,
    borderRadius: borderRadius.md,
    borderLeftWidth: 4,
    borderLeftColor: colors.error,
    marginBottom: spacing.lg,
  },
  errorLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.errorDark,
    marginBottom: spacing.sm,
  },
  errorMessage: {
    fontSize: 14,
    color: colors.errorDark,
    fontFamily: "monospace",
    lineHeight: 20,
  },
  debugInfo: {
    fontSize: 11,
    color: colors.errorDark,
    marginTop: spacing.md,
    fontFamily: "monospace",
    lineHeight: 16,
  },
  retryButton: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.primary,
    borderRadius: borderRadius.md,
    width: "100%",
    alignItems: "center",
  },
  retryButtonText: {
    color: colors.onPrimary,
    fontSize: 16,
    fontWeight: "600",
  },
});
