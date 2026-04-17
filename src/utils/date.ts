export const formatDate = (date: any): string => {
  if (!date) return 'N/A';
  
  // Handle object with seconds (like Firestore Timestamp or similar)
  if (date && typeof date === 'object' && 'seconds' in date) {
    return new Date(date.seconds * 1000).toLocaleDateString();
  }
  
  // Handle string or number
  try {
    const d = new Date(date);
    if (isNaN(d.getTime())) return 'Invalid Date';
    return d.toLocaleDateString();
  } catch (e) {
    return 'Invalid Date';
  }
};

export const formatTime = (date: any): string => {
  if (!date) return 'N/A';
  
  if (date && typeof date === 'object' && 'seconds' in date) {
    return new Date(date.seconds * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
  }
  
  try {
    const d = new Date(date);
    if (isNaN(d.getTime())) return 'Invalid Time';
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
  } catch (e) {
    return 'Invalid Time';
  }
};
