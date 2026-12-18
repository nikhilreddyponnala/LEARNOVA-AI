export function getTimeBasedGreeting(date = new Date()): {
  greeting: 'Good Morning' | 'Good Afternoon' | 'Good Evening';
  periodHint: string;
} {
  const hour = date.getHours();
  if (hour < 12) {
    return {
      greeting: 'Good Morning',
      periodHint: 'Start your day with focused concepts and active recall.',
    };
  }
  if (hour < 17) {
    return {
      greeting: 'Good Afternoon',
      periodHint: 'Keep your momentum going with interactive mind maps and quizzes.',
    };
  }
  return {
    greeting: 'Good Evening',
    periodHint: 'Review key notes, test your recall, and wrap up today’s study goals.',
  };
}
