// English is the base language: every text in the code is English and is also its key.
// To add a language, add another dictionary; missing texts fall back to English.
const es = {
  'Loading your data…': 'Cargando tus datos…', 'Loading…': 'Cargando…',
  Summary: 'Resumen', Investments: 'Inversiones', Withdrawals: 'Retiros', Activity: 'Movimientos', Support: 'Soporte', Admin: 'Administración',
  Sections: 'Secciones', Language: 'Idioma', 'Sign out': 'Salir', 'Sign in': 'Entrar', Email: 'Correo', Password: 'Contraseña',
  'Canada Coin is not a bank and does not accept new deposits or investments. Here you can check your funds, collect matured investments and withdraw.': 'Canada Coin no es un banco y no acepta nuevos depósitos ni inversiones. Aquí puedes consultar tus fondos, cobrar lo vencido y retirar.',
  'Sign in to see your investments and withdraw your funds.': 'Entra para ver tus inversiones y retirar tus fondos.',
  'Forgot my password': 'Olvidé mi contraseña', 'Enter your email first.': 'Escribe primero tu correo.',
  'If an account exists for that email, you will receive a link.': 'Si existe una cuenta con ese correo, recibirás un enlace.',
  'Available balance': 'Saldo disponible', Withdraw: 'Retirar', '{amount} ready to collect': '{amount} listos para cobrar',
  'One investment has matured. Move it to your balance →': 'Una inversión ha vencido. Pasar a tu saldo →',
  '{n} investments have matured. Move them to your balance →': '{n} inversiones han vencido. Pasar a tu saldo →',
  'Invested, not matured': 'Invertido, sin vencer', 'Interest earned': 'Interés acumulado', 'Withdrawals in progress': 'Retiros en curso',
  Investment: 'Inversión', Matured: 'Vencida', 'In progress': 'En curso', Invested: 'Invertido', 'Interest to date': 'Interés hasta hoy', 'Total interest': 'Interés total',
  Collected: 'Cobrado', 'At maturity': 'Al vencimiento', 'Elapsed term': 'Plazo transcurrido', '{n} days left': 'faltan {n} días',
  'Move {amount} to my balance': 'Pasar {amount} a mi saldo', 'You have no investments': 'No tienes inversiones',
  'Any investment will appear here with its maturity date.': 'Cuando exista alguna, la verás aquí con su vencimiento.',
  'Collect investment': 'Cobrar inversión', 'Move to my balance': 'Pasar a mi saldo',
  '{total} will be added to your balance: {amount} invested and {interest} interest.': 'Se sumarán {total} a tu saldo: {amount} invertidos y {interest} de interés.',
  '{amount} added to your balance.': '{amount} añadidos a tu saldo.', 'This investment has not matured yet.': 'La inversión todavía no ha vencido.',
  'You can withdraw': 'Puedes retirar', 'Request withdrawal': 'Solicitar retiro',
  'Maximum {max} per day. Fee {rate}%, minimum {min} ({intl} for international transfers).': 'Máximo {max} al día. Comisión del {rate} %, mínimo {min} ({intl} si es internacional).',
  'you receive {amount}': 'recibes {amount}', 'Reason: {reason}': 'Motivo: {reason}', 'No reason given': 'Sin motivo indicado',
  'No withdrawals': 'Sin retiros', 'Your requests will appear here with their status.': 'Tus solicitudes aparecerán aquí con su estado.',
  'Amount in USD': 'Importe en USD', 'Where you receive it': 'Dónde lo recibes', 'Send request': 'Enviar solicitud', 'Missing: {field}.': 'Falta: {field}.',
  'Check the PayPal email.': 'Revisa el correo de PayPal.', 'Request sent. The amount is reserved until it is paid.': 'Solicitud enviada. El importe queda reservado hasta que se pague.',
  'Fee {fee}. You receive {net}.': 'Comisión {fee}. Recibes {net}.',
  'Bank account': 'Cuenta bancaria', Bank: 'Banco', 'Account number': 'Número de cuenta', 'Account holder': 'Titular', 'Account type': 'Tipo de cuenta',
  'PayPal email': 'Correo de PayPal', Cryptocurrency: 'Criptomoneda', 'Wallet address': 'Dirección de la billetera', Network: 'Red',
  'International bank': 'Banco internacional', 'Bank country': 'País del banco', 'Account or IBAN': 'Cuenta o IBAN', 'Routing number': 'Número de ruta', 'SWIFT/BIC (optional)': 'SWIFT/BIC (opcional)',
  'Enter a valid amount.': 'Escribe un importe válido.', 'Use at most two decimals.': 'Usa dos decimales como máximo.', 'The minimum is {amount}.': 'El mínimo es {amount}.',
  'The amount exceeds your available balance.': 'El importe supera tu saldo disponible.', 'The fee is equal to or higher than the amount. Withdraw more.': 'La comisión es igual o mayor que el importe. Retira una cantidad mayor.',
  'You can withdraw {amount} at most today.': 'Hoy puedes retirar {amount} como máximo.',
  Deposit: 'Depósito', Withdrawal: 'Retiro', 'Investment {plan}': 'Inversión {plan}', 'Investment collected {plan}': 'Cobro de inversión {plan}', 'Balance correction': 'Corrección de saldo',
  'No activity': 'Sin movimientos', 'Your deposits, collections and withdrawals will appear here.': 'Tus depósitos, cobros y retiros aparecerán aquí.',
  'Write your question. We will reply to {email}.': 'Escribe tu consulta. La respuesta llegará a {email}.', Subject: 'Asunto', Message: 'Mensaje', 'Send question': 'Enviar consulta',
  'Enter the subject and the message.': 'Escribe el asunto y el mensaje.', 'Question sent.': 'Consulta enviada.',
  Pending: 'Pendiente', Processing: 'En proceso', Approved: 'Aprobado', Paid: 'Pagado', Rejected: 'Rechazado', Cancelled: 'Cancelado', Cancel: 'Cancelar',
  'Firebase rejected the operation. No money was moved. Reload the page and try again.': 'Firebase rechazó la operación. No se movió dinero. Recarga la página y prueba otra vez.',
  'No connection. Nothing was saved.': 'No hay conexión. No se guardó nada.', 'Too many attempts. Wait a few minutes.': 'Demasiados intentos. Espera unos minutos.',
  'Incorrect email or password.': 'Correo o contraseña incorrectos.', 'The operation could not be completed.': 'No se pudo completar la operación.',
  'Some of your data could not be read. Reload the page.': 'No se pudieron leer todos tus datos. Recarga la página.', 'The Firebase rules do not grant administrator access.': 'Faltan permisos de administrador en las reglas de Firebase.',
  'Total owed to users': 'Total que se debe a los usuarios', Balances: 'Saldos', 'Matured, not collected': 'Vencido sin cobrar', 'Not matured': 'Por vencer', 'Withdrawals to pay': 'Retiros por pagar',
  'gross {amount}': 'bruto {amount}', Reject: 'Rechazar', 'Already paid': 'Ya está pagado', 'Nothing pending': 'Nada pendiente', 'There are no withdrawals to pay.': 'No hay retiros por pagar.',
  'Old unresolved deposits': 'Depósitos antiguos sin resolver', Resolve: 'Resolver', Accounts: 'Cuentas', User: 'Usuario', Balance: 'Saldo', 'From records': 'Según registros', Difference: 'Diferencia', Correct: 'Corregir',
  Questions: 'Consultas', Close: 'Cerrar', 'Old withdrawal: was the amount already deducted from the balance?': 'Retiro antiguo: ¿el importe ya se descontó del saldo?', 'Choose…': 'Elige…', Yes: 'Sí', No: 'No',
  'Mark as paid': 'Marcar como pagado', 'Confirm payment': 'Confirmar pago', 'Confirm only if you already sent {amount} to {name}. This app does not send money.': 'Confirma solo si ya enviaste {amount} a {name}. Esta app no envía dinero.',
  'State whether the amount was already deducted.': 'Indica si el importe ya se descontó.', 'The balance is too low to deduct this withdrawal.': 'El saldo no alcanza para descontar este retiro.', 'Withdrawal marked as paid.': 'Retiro marcado como pagado.',
  'Reject withdrawal': 'Rechazar retiro', 'If the amount was deducted, {amount} returns to the user’s balance.': 'Si el importe estaba descontado, {amount} vuelven al saldo del usuario.', Reason: 'Motivo',
  'Enter the reason; the user will see it.': 'Escribe el motivo; el usuario lo verá.', 'Withdrawal rejected.': 'Retiro rechazado.', 'Resolve deposit': 'Resolver depósito', Save: 'Guardar',
  '{amount} from {name}. Check with your bank whether it arrived.': '{amount} de {name}. Comprueba en tu banco si llegó.', Result: 'Resultado', 'Arrived: add to balance': 'Llegó: sumar al saldo', 'Did not arrive: reject': 'No llegó: rechazar',
  'Choose a result.': 'Elige un resultado.', 'Deposit resolved.': 'Depósito resuelto.', 'First resolve this user’s old pending withdrawals.': 'Resuelve primero los retiros antiguos pendientes de este usuario.',
  'Correct balance': 'Corregir saldo', '{name} has {balance} and the records add up to {expected}. Review the withdrawals before correcting.': '{name} tiene {balance} y sus registros suman {expected}. Revisa sus retiros antes de corregir.',
  'Correct balance in USD': 'Saldo correcto en USD', 'Enter a valid balance.': 'Escribe un saldo válido.', 'Enter the reason.': 'Escribe el motivo.', 'Balance corrected.': 'Saldo corregido.',
  Basic: 'Básico',
};
const DICTS = { en: {}, es };
export const LANGS = { en: 'English', es: 'Español' };

let lang = 'en';
try { const saved = localStorage.getItem('cc-lang'); if (DICTS[saved]) lang = saved; } catch { /* sin almacenamiento */ }
const apply = () => { if (typeof document !== 'undefined') document.documentElement.lang = lang; };
apply();

export const getLang = () => lang;
export const locale = () => (lang === 'es' ? 'es-ES' : 'en-US');
export function setLang(next) {
  if (!DICTS[next]) return;
  lang = next; apply();
  try { localStorage.setItem('cc-lang', next); } catch { /* sin almacenamiento */ }
}
export const t = (text, vars = {}) => (DICTS[lang][text] ?? text).replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
// Plan names are stored in Spanish in the database.
export const plan = (name) => t({ 'Básico': 'Basic' }[name] || name || 'Investment');
