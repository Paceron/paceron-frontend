const mockGetState = jest.fn(() => ({ token: 'fake-jwt', userId: 1 }));
jest.mock('../store/auth-store.js', () => ({
  useAuthStore: { getState: (...args) => mockGetState(...args) },
}));

class FakeWebSocket {
  static instances = [];
  constructor(url) {
    this.url = url;
    this.readyState = 0; // CONNECTING
    this.sent = [];
    FakeWebSocket.instances.push(this);
  }
  send(data) {
    this.sent.push(data);
  }
  close() {
    this.readyState = 3; // CLOSED
    this.onclose?.({});
  }
  // Helpers de test, no parte de la API real de WebSocket
  simulateOpen() {
    this.readyState = 1; // OPEN
    this.onopen?.({});
  }
  simulateMessage(data) {
    this.onmessage?.({ data });
  }
  simulateClose() {
    this.readyState = 3;
    this.onclose?.({});
  }
}

describe('realtime-client', () => {
  let realtimeClient;

  beforeEach(() => {
    jest.resetModules();
    FakeWebSocket.instances = [];
    global.WebSocket = FakeWebSocket;
    jest.useFakeTimers();
    mockGetState.mockReturnValue({ token: 'fake-jwt', userId: 1 });
    // eslint-disable-next-line global-require
    realtimeClient = require('../services/realtime-client.js');
  });

  afterEach(() => {
    jest.useRealTimers();
    delete global.WebSocket;
  });

  test('connect() opens a socket with the auth token in the URL', () => {
    realtimeClient.connect();
    expect(FakeWebSocket.instances).toHaveLength(1);
    expect(FakeWebSocket.instances[0].url).toContain('token=fake-jwt');
  });

  test('connect() is idempotent while a socket is already open', () => {
    realtimeClient.connect();
    FakeWebSocket.instances[0].simulateOpen();
    realtimeClient.connect();
    expect(FakeWebSocket.instances).toHaveLength(1);
  });

  // Bug real, 2026-10-03: corredor cierra sesión e inicia sesión con OTRA
  // cuenta sin cerrar la app -- sin este guard, el socket viejo (todavía
  // abierto) seguía mandando `presence` como el usuario anterior para
  // siempre, el entrenador nunca veía al nuevo.
  test('connect() closes and reopens the socket when the active user changed while one is still open', () => {
    mockGetState.mockReturnValue({ token: 'token-a', userId: 1 });
    realtimeClient.connect();
    FakeWebSocket.instances[0].simulateOpen();

    mockGetState.mockReturnValue({ token: 'token-b', userId: 2 });
    realtimeClient.connect();

    expect(FakeWebSocket.instances).toHaveLength(2);
    expect(FakeWebSocket.instances[0].readyState).toBe(3); // viejo, cerrado
    expect(FakeWebSocket.instances[1].url).toContain('token=token-b');
  });

  test('connect() stays idempotent across calls for the SAME user', () => {
    mockGetState.mockReturnValue({ token: 'token-a', userId: 1 });
    realtimeClient.connect();
    FakeWebSocket.instances[0].simulateOpen();
    realtimeClient.connect();
    expect(FakeWebSocket.instances).toHaveLength(1);
  });

  test('status transitions to open on socket open, and listeners are notified', () => {
    const statusUpdates = [];
    realtimeClient.onStatusChange((status) => statusUpdates.push(status));
    realtimeClient.connect();
    expect(realtimeClient.getStatus()).toBe('connecting');
    FakeWebSocket.instances[0].simulateOpen();
    expect(realtimeClient.getStatus()).toBe('open');
    expect(statusUpdates).toContain('open');
  });

  test('subscribe() before the socket opens is sent once the socket opens', () => {
    realtimeClient.connect();
    realtimeClient.subscribe('session:42');
    const socket = FakeWebSocket.instances[0];
    expect(socket.sent).toHaveLength(0); // no envía nada mientras conecta
    socket.simulateOpen();
    const sentSubscribe = socket.sent.map((s) => JSON.parse(s)).find((m) => m.type === 'subscribe');
    expect(sentSubscribe).toMatchObject({ type: 'subscribe', channel: 'session:42' });
  });

  test('on(channel, cb) receives messages dispatched for that channel only', () => {
    realtimeClient.connect();
    const socket = FakeWebSocket.instances[0];
    socket.simulateOpen();
    const received = [];
    const otherReceived = [];
    realtimeClient.on('session:42', (msg) => received.push(msg));
    realtimeClient.on('session:99', (msg) => otherReceived.push(msg));
    socket.simulateMessage(JSON.stringify({ channel: 'session:42', type: 'control', event: 'announcement', ts: 1 }));
    expect(received).toHaveLength(1);
    expect(otherReceived).toHaveLength(0);
  });

  // Forma REAL del frame que relaya el backend para presence/control (no la
  // forma ideal que el protocolo documentaba): sin `channel` (solo
  // `update:set_event` lo trae) y con `event` ADENTRO de `payload` (se
  // pierde si viaja a nivel raíz -- ver el comentario de send() en
  // realtime-client.js). dispatchMessage tiene que reconstruir ambos antes de
  // que el listener los vea, para que el resto del código (reducers) pueda
  // seguir leyendo msg.event/msg.channel como si fueran nativos del protocolo.
  test('presence/control sin `channel`: se resuelve a la única suscripción activa', () => {
    realtimeClient.connect();
    const socket = FakeWebSocket.instances[0];
    socket.simulateOpen();
    realtimeClient.subscribe('session:42');
    const received = [];
    realtimeClient.on('session:42', (msg) => received.push(msg));
    socket.simulateMessage(JSON.stringify({ type: 'presence', from: 7, payload: { event: 'joined' } }));
    expect(received).toHaveLength(1);
    expect(received[0].event).toBe('joined');
    expect(received[0].payload).toEqual({}); // event ya extraído, no queda mezclado
    expect(received[0].from).toBe(7);
  });

  test('presence/control sin `channel` y con MÁS de un canal suscripto: se descarta (no se adivina)', () => {
    realtimeClient.connect();
    const socket = FakeWebSocket.instances[0];
    socket.simulateOpen();
    realtimeClient.subscribe('session:42');
    realtimeClient.subscribe('session:99');
    const receivedA = [];
    const receivedB = [];
    realtimeClient.on('session:42', (msg) => receivedA.push(msg));
    realtimeClient.on('session:99', (msg) => receivedB.push(msg));
    socket.simulateMessage(JSON.stringify({ type: 'presence', from: 7, payload: { event: 'joined' } }));
    expect(receivedA).toHaveLength(0);
    expect(receivedB).toHaveLength(0);
  });

  test('presence con payload real (position) conserva los campos junto al event extraído', () => {
    realtimeClient.connect();
    const socket = FakeWebSocket.instances[0];
    socket.simulateOpen();
    realtimeClient.subscribe('session:42');
    const received = [];
    realtimeClient.on('session:42', (msg) => received.push(msg));
    socket.simulateMessage(JSON.stringify({ type: 'presence', from: 7, payload: { event: 'position', latitude: -31.4, longitude: -64.2 } }));
    expect(received[0].event).toBe('position');
    expect(received[0].payload).toEqual({ latitude: -31.4, longitude: -64.2 });
  });

  test('off(channel, cb) stops delivering messages to that callback', () => {
    realtimeClient.connect();
    const socket = FakeWebSocket.instances[0];
    socket.simulateOpen();
    const received = [];
    const handler = (msg) => received.push(msg);
    realtimeClient.on('session:42', handler);
    realtimeClient.off('session:42', handler);
    socket.simulateMessage(JSON.stringify({ channel: 'session:42', type: 'control', ts: 1 }));
    expect(received).toHaveLength(0);
  });

  // `event` viaja DENTRO de `payload`, no a nivel raíz -- el backend real
  // (clientMessage, protocol.go) solo decodifica type/channel/payload; un
  // `event` a nivel raíz se pierde en el viaje de ida (lo descarta el
  // Unmarshal) y en el de vuelta (el relay arma el frame con solo
  // {type, from, payload}). Confirmado leyendo connection.go#apply,
  // 2026-10-02.
  test('send() folds `event` into `payload` (se pierde si viaja a nivel raíz del frame)', () => {
    realtimeClient.connect();
    const socket = FakeWebSocket.instances[0];
    socket.simulateOpen();
    realtimeClient.send('session:42', 'presence', undefined, { event: 'joined', payload: {} });
    const sentJoin = socket.sent.map((s) => JSON.parse(s)).find((m) => m.type === 'presence');
    expect(sentJoin.event).toBeUndefined();
    expect(sentJoin).toMatchObject({ channel: 'session:42', type: 'presence', payload: { event: 'joined' } });
  });

  test('send() is a silent no-op when the socket is not open', () => {
    realtimeClient.connect(); // todavía CONNECTING, no OPEN
    expect(() => realtimeClient.send('session:42', 'presence', undefined, { event: 'position' })).not.toThrow();
  });

  test('an unexpected close schedules a reconnect and status becomes reconnecting', () => {
    realtimeClient.connect();
    FakeWebSocket.instances[0].simulateOpen();
    FakeWebSocket.instances[0].simulateClose();
    expect(realtimeClient.getStatus()).toBe('reconnecting');
    jest.advanceTimersByTime(35000); // más que el backoff máximo (30s)
    expect(FakeWebSocket.instances).toHaveLength(2); // se abrió un segundo socket
  });

  test('resubscribes to previously subscribed channels after a reconnect', () => {
    realtimeClient.connect();
    realtimeClient.subscribe('session:42');
    FakeWebSocket.instances[0].simulateOpen();
    FakeWebSocket.instances[0].simulateClose();
    jest.advanceTimersByTime(35000);
    const secondSocket = FakeWebSocket.instances[1];
    secondSocket.simulateOpen();
    const sentSubscribe = secondSocket.sent.map((s) => JSON.parse(s)).find((m) => m.type === 'subscribe' && m.channel === 'session:42');
    expect(sentSubscribe).toBeDefined();
  });

  test('unsubscribe() removes the channel from the resubscribe list', () => {
    realtimeClient.connect();
    realtimeClient.subscribe('session:42');
    FakeWebSocket.instances[0].simulateOpen();
    realtimeClient.unsubscribe('session:42');
    FakeWebSocket.instances[0].simulateClose();
    jest.advanceTimersByTime(35000);
    const secondSocket = FakeWebSocket.instances[1];
    secondSocket.simulateOpen();
    const sentSubscribe = secondSocket.sent.map((s) => JSON.parse(s)).find((m) => m.type === 'subscribe' && m.channel === 'session:42');
    expect(sentSubscribe).toBeUndefined();
  });

  test('a pong message is swallowed and never dispatched to channel listeners', () => {
    realtimeClient.connect();
    const socket = FakeWebSocket.instances[0];
    socket.simulateOpen();
    const received = [];
    realtimeClient.on('session:42', (msg) => received.push(msg));
    socket.simulateMessage(JSON.stringify({ type: 'pong', ts: 1 }));
    expect(received).toHaveLength(0);
  });

  test('an unparseable message is ignored without throwing', () => {
    realtimeClient.connect();
    const socket = FakeWebSocket.instances[0];
    socket.simulateOpen();
    expect(() => socket.simulateMessage('not-json{{')).not.toThrow();
  });

  // onSubscribed/offSubscribed: el ACK real del servidor (no "ya pedimos
  // suscribirnos") es lo que gatea anunciar presence:joined -- ver el
  // comentario en hooks/use-realtime-channel.js para el bug que esto arregla.
  test('onSubscribed(channel, cb) fires when the server confirms that channel subscribed', () => {
    realtimeClient.connect();
    const socket = FakeWebSocket.instances[0];
    socket.simulateOpen();
    const acks = [];
    realtimeClient.onSubscribed('session:42', () => acks.push('session:42'));
    socket.simulateMessage(JSON.stringify({ type: 'subscribed', channel: 'session:99' }));
    expect(acks).toHaveLength(0); // canal distinto, no dispara
    socket.simulateMessage(JSON.stringify({ type: 'subscribed', channel: 'session:42' }));
    expect(acks).toEqual(['session:42']);
  });

  test('a subscribed ack is never dispatched to regular channel listeners', () => {
    realtimeClient.connect();
    const socket = FakeWebSocket.instances[0];
    socket.simulateOpen();
    const received = [];
    realtimeClient.on('session:42', (msg) => received.push(msg));
    socket.simulateMessage(JSON.stringify({ type: 'subscribed', channel: 'session:42' }));
    expect(received).toHaveLength(0);
  });

  test('offSubscribed(channel, cb) stops delivering acks to that callback', () => {
    realtimeClient.connect();
    const socket = FakeWebSocket.instances[0];
    socket.simulateOpen();
    const acks = [];
    const handler = () => acks.push('fired');
    realtimeClient.onSubscribed('session:42', handler);
    realtimeClient.offSubscribed('session:42', handler);
    socket.simulateMessage(JSON.stringify({ type: 'subscribed', channel: 'session:42' }));
    expect(acks).toHaveLength(0);
  });

  test('resubscribing (reconnect) fires onSubscribed again -- re-announces joined', () => {
    realtimeClient.connect();
    realtimeClient.subscribe('session:42');
    const acks = [];
    realtimeClient.onSubscribed('session:42', () => acks.push('ack'));
    const ackMsg = JSON.stringify({ type: 'subscribed', channel: 'session:42' });
    FakeWebSocket.instances[0].simulateOpen();
    FakeWebSocket.instances[0].simulateMessage(ackMsg); // el servidor confirma la 1ra suscripción
    expect(acks).toEqual(['ack']);
    FakeWebSocket.instances[0].simulateClose();
    jest.advanceTimersByTime(35000);
    FakeWebSocket.instances[1].simulateOpen();
    FakeWebSocket.instances[1].simulateMessage(ackMsg); // y de nuevo tras la reconexión
    expect(acks).toEqual(['ack', 'ack']);
  });

  test('control frames sent while connecting are queued and flushed on open', () => {
    realtimeClient.connect();
    realtimeClient.send('session:42', 'control', undefined, { event: 'session_finished' });
    const socket = FakeWebSocket.instances[0];
    expect(socket.sent).toHaveLength(0);
    socket.simulateOpen();
    const sentControl = socket.sent
      .map((s) => JSON.parse(s))
      .find((m) => m.type === 'control');
    expect(sentControl).toMatchObject({
      channel: 'session:42',
      type: 'control',
      payload: { event: 'session_finished' },
    });
  });

  test('non-control frames sent while connecting stay ephemeral (not queued)', () => {
    realtimeClient.connect();
    realtimeClient.send('session:42', 'presence', undefined, { event: 'joined' });
    FakeWebSocket.instances[0].simulateOpen();
    const sentPresence = FakeWebSocket.instances[0].sent
      .map((s) => JSON.parse(s))
      .find((m) => m.type === 'presence');
    expect(sentPresence).toBeUndefined();
  });

  test('disconnect() drops queued control frames from the previous connection', () => {
    realtimeClient.connect();
    realtimeClient.send('session:42', 'control', undefined, { event: 'session_finished' });
    realtimeClient.disconnect();

    realtimeClient.connect();
    const secondSocket = FakeWebSocket.instances[1];
    secondSocket.simulateOpen();
    const sentControl = secondSocket.sent
      .map((s) => JSON.parse(s))
      .find((m) => m.type === 'control');
    expect(sentControl).toBeUndefined();
  });

  test('unsubscribe() drops only queued control frames for that channel', () => {
    realtimeClient.connect();
    realtimeClient.send('session:42', 'control', undefined, { event: 'session_finished' });
    realtimeClient.send('session:99', 'control', undefined, { event: 'session_finished' });
    realtimeClient.unsubscribe('session:42');

    const socket = FakeWebSocket.instances[0];
    socket.simulateOpen();
    const sentControls = socket.sent
      .map((s) => JSON.parse(s))
      .filter((m) => m.type === 'control');
    expect(sentControls).toHaveLength(1);
    expect(sentControls[0].channel).toBe('session:99');
  });

  test('closes a dead socket when heartbeat gets no pong', () => {
    realtimeClient.connect();
    const socket = FakeWebSocket.instances[0];
    socket.simulateOpen();
    jest.advanceTimersByTime(50001);
    expect(socket.readyState).toBe(3);
    expect(realtimeClient.getStatus()).toBe('reconnecting');
  });

  test('keeps the socket alive when pong responds to heartbeat pings', () => {
    realtimeClient.connect();
    const socket = FakeWebSocket.instances[0];
    socket.simulateOpen();
    jest.advanceTimersByTime(25000);
    socket.simulateMessage(JSON.stringify({ type: 'pong' }));
    jest.advanceTimersByTime(25000);
    expect(socket.readyState).toBe(1);
    expect(realtimeClient.getStatus()).toBe('open');
  });
});
