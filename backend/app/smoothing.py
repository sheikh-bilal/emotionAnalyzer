"""
Temporal Smoothing Module

Implements rolling window smoothing for emotion predictions.
Reduces flickering and creates more stable emotion outputs.
"""

import time
from collections import deque
from typing import Dict, Optional, Tuple
import logging

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Standard emotion labels
EMOTION_LABELS = [
    "happy", "neutral", "sad", "angry",
    "fear", "surprise", "disgust"
]


class SessionBuffer:
    """
    Rolling buffer for emotion history of a single session.

    Maintains a window of recent emotion predictions for temporal smoothing.
    Automatically expires old entries based on timestamp.
    """

    def __init__(self, max_size: int = 10, max_age_seconds: int = 30):
        """
        Initialize session buffer.

        Args:
            max_size: Maximum number of frames to keep in buffer
            max_age_seconds: Maximum age of entries before expiration
        """
        self.max_size = max_size
        self.max_age_seconds = max_age_seconds

        # Deque stores tuples of (timestamp, emotions_dict)
        self.buffer: deque = deque(maxlen=max_size)

    def add(self, emotions: Dict[str, float], timestamp: int) -> None:
        """
        Add a new emotion prediction to the buffer.

        Args:
            emotions: Dictionary of emotion scores
            timestamp: Unix timestamp in milliseconds
        """
        self.buffer.append((timestamp, emotions.copy()))

    def get_smoothed(self) -> Optional[Dict[str, float]]:
        """
        Calculate smoothed emotion scores using weighted average.

        More recent predictions have higher weight (exponential decay).

        Returns:
            Smoothed emotion dictionary, or None if buffer is empty
        """
        if not self.buffer:
            return None

        # Remove expired entries
        current_time = int(time.time() * 1000)
        cutoff_time = current_time - (self.max_age_seconds * 1000)

        # Filter valid entries
        valid_entries = [
            (ts, emo) for ts, emo in self.buffer
            if ts >= cutoff_time
        ]

        if not valid_entries:
            return None

        # Calculate weighted average (exponential decay)
        # Most recent = weight 1.0, oldest = weight ~0.2
        # More aggressive weighting for faster emotion response
        n = len(valid_entries)
        smoothed = {label: 0.0 for label in EMOTION_LABELS}
        total_weight = 0.0

        for i, (_, emotions) in enumerate(valid_entries):
            # More aggressive exponential weight: newer = much higher
            # This allows faster emotion changes
            weight = 0.2 + (0.8 * (i / (n - 1)) ** 1.5) if n > 1 else 1.0

            for label in EMOTION_LABELS:
                smoothed[label] += emotions.get(label, 0.0) * weight

            total_weight += weight

        # Normalize
        if total_weight > 0:
            smoothed = {k: v / total_weight for k, v in smoothed.items()}

        return smoothed

    def get_dominant_emotion(self) -> Tuple[str, float]:
        """
        Get the dominant emotion from smoothed scores.

        Returns:
            Tuple of (emotion_label, confidence_score)
        """
        smoothed = self.get_smoothed()

        if not smoothed:
            return "neutral", 0.0

        dominant = max(smoothed.items(), key=lambda x: x[1])
        return dominant[0], dominant[1]

    def clear(self) -> None:
        """Clear all entries from the buffer."""
        self.buffer.clear()

    def size(self) -> int:
        """Return current buffer size."""
        return len(self.buffer)


class TemporalSmoother:
    """
    Multi-session temporal smoothing manager.

    Manages session buffers and provides smoothed emotion predictions.
    Uses exponential weighting for more stable outputs.
    """

    def __init__(self, window_size: int = 5, max_age_seconds: int = 30):
        """
        Initialize temporal smoother.

        Args:
            window_size: Number of frames to use for smoothing (3-7 recommended)
                         Smaller = faster response, Larger = more stable
            max_age_seconds: Maximum age of predictions to include
        """
        self.window_size = window_size
        self.max_age_seconds = max_age_seconds

        # Map session_id -> SessionBuffer
        self.sessions: Dict[str, SessionBuffer] = {}

        logger.info(f"TemporalSmoother initialized with window_size={window_size}")

    def smooth(
        self,
        session_id: str,
        emotions: Dict[str, float],
        timestamp: int,
        min_confidence: float = 0.55  # PATCH: Raised from 0.35 to reduce false sad/fear
    ) -> Tuple[Optional[Dict[str, float]], Optional[str], Optional[float]]:
        """
        Add a new prediction and get smoothed results.

        Args:
            session_id: Unique session identifier
            emotions: Raw emotion scores from analyzer
            timestamp: Unix timestamp in milliseconds
            min_confidence: Minimum confidence threshold (default 0.55, PATCHED)

        Returns:
            Tuple of (smoothed_emotions, dominant_emotion, confidence)
            Returns (None, None, None) if confidence is below threshold
        """
        # Get dominant emotion to check confidence
        dominant = max(emotions.items(), key=lambda x: x[1])
        confidence = dominant[1]

        # Confidence filtering: ignore low-confidence predictions
        if confidence < min_confidence:
            logger.debug(f"Low confidence ({confidence:.3f} < {min_confidence}), skipping update")
            return None, None, None

        # Get or create session buffer
        if session_id not in self.sessions:
            self.sessions[session_id] = SessionBuffer(
                max_size=self.window_size,
                max_age_seconds=self.max_age_seconds
            )
            logger.debug(f"Created new session buffer: {session_id}")

        buffer = self.sessions[session_id]

        # Add new prediction
        buffer.add(emotions, timestamp)

        # Get smoothed results
        smoothed = buffer.get_smoothed()

        if smoothed is None:
            # Not enough data yet, return raw
            smoothed = emotions

        # Get dominant emotion from smoothed results
        dominant = max(smoothed.items(), key=lambda x: x[1])

        return smoothed, dominant[0], dominant[1]

    def get_session_history(
        self,
        session_id: str,
        limit: int = 60
    ) -> list[Dict[str, any]]:
        """
        Get emotion history for a session (for charts).

        Args:
            session_id: Session identifier
            limit: Maximum number of history entries

        Returns:
            List of {timestamp, emotion, confidence, all_emotions} dicts
        """
        if session_id not in self.sessions:
            return []

        buffer = self.sessions[session_id]
        history = []

        for timestamp, emotions in list(buffer.buffer)[-limit:]:
            dominant = max(emotions.items(), key=lambda x: x[1])
            history.append({
                "timestamp": timestamp,
                "emotion": dominant[0],
                "confidence": dominant[1],
                "all_emotions": emotions.copy()
            })

        return history

    def clear_session(self, session_id: str) -> None:
        """
        Clear all data for a specific session.

        Call this when a user ends their session to free memory.

        Args:
            session_id: Session identifier to clear
        """
        if session_id in self.sessions:
            self.sessions[session_id].clear()
            del self.sessions[session_id]
            logger.debug(f"Cleared session: {session_id}")

    def cleanup_expired_sessions(self, max_age_seconds: int = 3600) -> int:
        """
        Remove sessions that haven't been updated recently.

        Args:
            max_age_seconds: Maximum session age before cleanup

        Returns:
            Number of sessions removed
        """
        current_time = int(time.time() * 1000)
        cutoff_time = current_time - (max_age_seconds * 1000)

        expired_sessions = []

        for session_id, buffer in self.sessions.items():
            if buffer.buffer:
                last_timestamp = buffer.buffer[-1][0]
                if last_timestamp < cutoff_time:
                    expired_sessions.append(session_id)
            else:
                # Empty buffer, can be removed
                expired_sessions.append(session_id)

        for session_id in expired_sessions:
            del self.sessions[session_id]

        if expired_sessions:
            logger.info(f"Cleaned up {len(expired_sessions)} expired sessions")

        return len(expired_sessions)

    def get_active_session_count(self) -> int:
        """Return the number of active sessions."""
        return len(self.sessions)


# =============================================================================
# Utility Functions
# =============================================================================
def calculate_emotion_change_score(
    previous: Dict[str, float],
    current: Dict[str, float]
) -> float:
    """
    Calculate how much emotion scores have changed.

    Useful for detecting rapid emotion switches or stability.

    Args:
        previous: Previous emotion scores
        current: Current emotion scores

    Returns:
        Change score (0 = no change, 1 = completely different)
    """
    if not previous or not current:
        return 0.0

    # Calculate Euclidean distance between emotion vectors
    diff_sum = 0.0
    for label in EMOTION_LABELS:
        diff = current.get(label, 0.0) - previous.get(label, 0.0)
        diff_sum += diff * diff

    return min(diff_sum ** 0.5, 1.0)


def is_emotion_stable(
    buffer: SessionBuffer,
    threshold: float = 0.2
) -> bool:
    """
    Check if emotions have been stable over recent frames.

    Args:
        buffer: Session buffer to check
        threshold: Maximum allowed change for stability

    Returns:
        True if emotions are stable
    """
    if buffer.size() < 3:
        return False

    # Get last few entries
    entries = list(buffer.buffer)
    if len(entries) < 2:
        return True

    # Check max change between consecutive entries
    for i in range(1, len(entries)):
        change = calculate_emotion_change_score(
            entries[i-1][1],
            entries[i][1]
        )
        if change > threshold:
            return False

    return True
