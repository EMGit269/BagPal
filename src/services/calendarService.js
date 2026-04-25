import { CapacitorCalendar } from '@ebarooni/capacitor-calendar';

/**
 * Calendar Service for BagPal
 * Handles fetching events from the mobile device calendar
 */
export const calendarService = {
  /**
   * Check and request calendar permissions
   */
  async requestPermissions() {
    try {
      const { result: status } = await CapacitorCalendar.checkAllPermissions();
      
      if (status.readCalendar !== 'granted') {
        const { result: permState } = await CapacitorCalendar.requestFullCalendarAccess();
        return permState === 'granted';
      }
      
      return true;
    } catch (error) {
      console.error('Error requesting calendar permissions:', error);
      return false;
    }
  },

  /**
   * Fetch events for a given range (default: next 30 days)
   */
  async fetchEvents(daysAhead = 30) {
    try {
      const hasPermission = await this.requestPermissions();
      if (!hasPermission) {
        throw new Error('Calendar permission not granted');
      }

      const now = new Date();
      const startDate = now.getTime();
      const endDate = now.getTime() + (daysAhead * 24 * 60 * 60 * 1000);

      const { result } = await CapacitorCalendar.listEventsInRange({
        from: startDate,
        to: endDate
      });

      return this.mapEventsToSchedules(result);
    } catch (error) {
      console.error('Error fetching calendar events:', error);
      throw error;
    }
  },

  /**
   * Map Capacitor Calendar events to BagPal Schedule format
   */
  mapEventsToSchedules(events) {
    return events.map(event => {
      const start = new Date(Number(event.startDate));
      const end = new Date(Number(event.endDate));
      
      // Determine if it's a multi-day event or single day
      const isMultiDay = start.toDateString() !== end.toDateString();
      
      if (isMultiDay) {
        return {
          id: `cal-${event.id}-${Date.now()}`,
          title: event.title,
          type: 'travel',
          startDate: this.formatDate(start),
          endDate: this.formatDate(end),
          startTime: this.formatTime(start),
          endTime: this.formatTime(end),
          detectionInterval: '60', // Default for travel
          note: event.description || event.location || '从系统日历导入'
        };
      } else {
        return {
          id: `cal-${event.id}-${Date.now()}`,
          title: event.title,
          type: 'specific',
          date: this.formatDate(start),
          time: this.formatTime(start),
          reminder: 30, // Default reminder
          note: event.description || event.location || '从系统日历导入'
        };
      }
    });
  },

  /**
   * Helper to format date as YYYY-MM-DD
   */
  formatDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  },

  /**
   * Helper to format time as HH:mm
   */
  formatTime(date) {
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${hours}:${minutes}`;
  }
};
