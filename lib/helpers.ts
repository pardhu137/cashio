export function formatCurrency(amount: number): string {
  return '\u20B9' + amount.toLocaleString('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });
}

export function formatDate(dateString: string): string {
  const d = new Date(dateString);
  const day = d.getDate();
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${day} ${months[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatTime(dateString: string): string {
  const d = new Date(dateString);
  let hours = d.getHours();
  const minutes = d.getMinutes();
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12 || 12;
  return `${hours}:${String(minutes).padStart(2, '0')} ${ampm}`;
}

export function formatDateTime(dateString: string): string {
  return `${formatDate(dateString)}, ${formatTime(dateString)}`;
}

export function todayDateString(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function getEventLabel(type: string): string {
  switch (type) {
    case 'NEW_LOAN': return 'New Loan';
    case 'RENEW_LOAN': return 'Renewed Loan';
    case 'INSTALLMENT_PAYMENT': return 'Payment';
    case 'EXPENSE': return 'Expense';
    case 'CAPITAL_ADDED': return 'Capital Added';
    case 'ONBOARDING_BALANCE': return 'Opening Balance';
    default: return type;
  }
}

export function getEventColor(type: string): string {
  switch (type) {
    case 'NEW_LOAN': return '#1E88E5';
    case 'RENEW_LOAN': return '#7B1FA2';
    case 'INSTALLMENT_PAYMENT': return '#43A047';
    case 'EXPENSE': return '#E53935';
    case 'CAPITAL_ADDED': return '#FF8F00';
    case 'ONBOARDING_BALANCE': return '#00897B';
    default: return '#6B7280';
  }
}

export function getEventIcon(type: string): { name: string; family: 'Ionicons' | 'MaterialIcons' | 'Feather' } {
  switch (type) {
    case 'NEW_LOAN': return { name: 'add-circle', family: 'Ionicons' };
    case 'RENEW_LOAN': return { name: 'refresh-circle', family: 'Ionicons' };
    case 'INSTALLMENT_PAYMENT': return { name: 'checkmark-circle', family: 'Ionicons' };
    case 'EXPENSE': return { name: 'remove-circle', family: 'Ionicons' };
    case 'CAPITAL_ADDED': return { name: 'arrow-up-circle', family: 'Ionicons' };
    case 'ONBOARDING_BALANCE': return { name: 'wallet', family: 'Ionicons' };
    default: return { name: 'ellipse', family: 'Ionicons' };
  }
}
