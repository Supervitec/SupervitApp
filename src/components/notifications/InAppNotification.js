import React, { useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Animated,
  Dimensions,
  PanGestureHandler,
  State,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../styles/colors';
import { StyleSheet } from 'react-native';

const { width: screenWidth } = Dimensions.get('window');

const InAppNotification = ({
  visible,
  title,
  message,
  type = 'info',
  duration = 4000,
  onPress,
  onDismiss,
  actionText,
  onAction,
}) => {
  const insets = useSafeAreaInsets();
  const translateY = useRef(new Animated.Value(-100)).current;
  const translateX = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const timeoutRef = useRef(null);

  useEffect(() => {
    if (visible) {
      showNotification();
    } else {
      hideNotification();
    }

    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [visible]);

  const showNotification = () => {
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();

    // Auto dismiss
    if (duration > 0) {
      timeoutRef.current = setTimeout(() => {
        onDismiss?.();
      }, duration);
    }
  };

  const hideNotification = () => {
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: -100,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start();
  };

  const handleSwipeGesture = (event) => {
    if (event.nativeEvent.state === State.ACTIVE) {
      translateX.setValue(event.nativeEvent.translationX);
    } else if (event.nativeEvent.state === State.END) {
      const { translationX, velocityX } = event.nativeEvent;
      
      if (Math.abs(translationX) > screenWidth * 0.3 || Math.abs(velocityX) > 500) {
        // Swipe to dismiss
        Animated.timing(translateX, {
          toValue: translationX > 0 ? screenWidth : -screenWidth,
          duration: 200,
          useNativeDriver: true,
        }).start(() => {
          onDismiss?.();
          translateX.setValue(0);
        });
      } else {
        // Spring back
        Animated.spring(translateX, {
          toValue: 0,
          useNativeDriver: true,
        }).start();
      }
    }
  };

  const getTypeConfig = () => {
    const configs = {
      success: {
        backgroundColor: colors.success,
        icon: 'checkmark-circle',
        iconColor: colors.surface,
      },
      error: {
        backgroundColor: colors.error,
        icon: 'alert-circle',
        iconColor: colors.surface,
      },
      warning: {
        backgroundColor: colors.warning,
        icon: 'warning',
        iconColor: colors.surface,
      },
      info: {
        backgroundColor: colors.info,
        icon: 'information-circle',
        iconColor: colors.surface,
      },
    };

    return configs[type] || configs.info;
  };

  const typeConfig = getTypeConfig();

  if (!visible) return null;

  return (
    <Animated.View
      style={[
        styles.container,
        {
          top: insets.top + 10,
          transform: [
            { translateY },
            { translateX },
          ],
          opacity,
        },
      ]}
    >
      <PanGestureHandler onHandlerStateChange={handleSwipeGesture}>
        <Animated.View>
          <TouchableOpacity
            style={[
              styles.notification,
              { backgroundColor: typeConfig.backgroundColor }
            ]}
            onPress={onPress}
            activeOpacity={0.9}
          >
            <View style={styles.content}>
              <Ionicons
                name={typeConfig.icon}
                size={24}
                color={typeConfig.iconColor}
                style={styles.icon}
              />
              
              <View style={styles.textContainer}>
                <Text style={styles.title} numberOfLines={1}>
                  {title}
                </Text>
                {message && (
                  <Text style={styles.message} numberOfLines={2}>
                    {message}
                  </Text>
                )}
              </View>

              {actionText && (
                <TouchableOpacity
                  style={styles.actionButton}
                  onPress={onAction}
                >
                  <Text style={styles.actionText}>{actionText}</Text>
                </TouchableOpacity>
              )}

              <TouchableOpacity
                style={styles.dismissButton}
                onPress={onDismiss}
              >
                <Ionicons
                  name="close"
                  size={20}
                  color={typeConfig.iconColor}
                />
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </Animated.View>
      </PanGestureHandler>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 1000,
  },
  notification: {
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  icon: {
    marginRight: 12,
  },
  textContainer: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.surface,
    marginBottom: 2,
  },
  message: {
    fontSize: 14,
    color: colors.surface,
    opacity: 0.9,
  },
  actionButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    marginRight: 8,
  },
  actionText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.surface,
  },
  dismissButton: {
    padding: 4,
  },
});

export default InAppNotification;