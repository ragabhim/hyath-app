import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import HyAthApp from './App';

// ── fixtures ───────────────────────────────────────────────────────────────────

const TEST_USER = {
  id: 'user_test_123',
  username: 'testuser',
  password: 'testpass',
  name: 'Test',
  age: 25,
  gender: 'female',
  height: 165,
  weight: 60,
  activities: ['gym', 'running'],
  goals: {
    gym: ['hit the gym 3x/week'],
    running: ['run 2x/week'],
  },
  created_at: new Date().toISOString(),
};

// ── helpers ────────────────────────────────────────────────────────────────────

const seedUser = (user = TEST_USER) => {
  localStorage.setItem('hyath_user_id', user.id);
  localStorage.setItem('hyath_user_data', JSON.stringify(user));
  localStorage.setItem('hyath_all_users', JSON.stringify([user]));
};

const getWorkouts = () =>
  JSON.parse(localStorage.getItem('hyath_workouts') || '[]');

// Clicks Start then Finish and waits for the record to land in localStorage
const completeWorkout = async () => {
  fireEvent.click(await screen.findByRole('button', { name: /start/i }));
  fireEvent.click(await screen.findByRole('button', { name: /finish/i }));
  await waitFor(() => expect(getWorkouts().length).toBeGreaterThan(0));
};

// ── global setup ───────────────────────────────────────────────────────────────

beforeEach(() => {
  localStorage.clear();
  // silence expected supabase/console noise so test output stays readable
  jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();   // restores console.error and any fetch spies
  jest.useRealTimers();     // safety net — ensures fake timers never leak between tests
});

// ─────────────────────────────────────────────────────────────────────────────
// 1. localStorage record — structure and correctness
//    The same `record` object is POSTed to Supabase when configured,
//    so these assertions cover both the local cache and the DB payload.
// ─────────────────────────────────────────────────────────────────────────────

describe('workouts record written on finish', () => {
  test('exactly one record is added to hyath_workouts', async () => {
    seedUser();
    render(<HyAthApp />);
    await completeWorkout();

    expect(getWorkouts()).toHaveLength(1);
  });

  test('record has all five required DB columns', async () => {
    seedUser();
    render(<HyAthApp />);
    await completeWorkout();

    const [rec] = getWorkouts();
    ['user_id', 'activity', 'title', 'completed_at', 'duration'].forEach(col =>
      expect(rec).toHaveProperty(col)
    );
  });

  test('user_id matches the logged-in user', async () => {
    seedUser();
    render(<HyAthApp />);
    await completeWorkout();

    expect(getWorkouts()[0].user_id).toBe(TEST_USER.id);
  });

  test('activity is one of the user\'s configured activities', async () => {
    seedUser();
    render(<HyAthApp />);
    await completeWorkout();

    expect(TEST_USER.activities).toContain(getWorkouts()[0].activity);
  });

  test('title is a non-empty string', async () => {
    seedUser();
    render(<HyAthApp />);
    await completeWorkout();

    const { title } = getWorkouts()[0];
    expect(typeof title).toBe('string');
    expect(title.length).toBeGreaterThan(0);
  });

  test('completed_at is a valid ISO 8601 timestamp within the test window', async () => {
    const before = Date.now();
    seedUser();
    render(<HyAthApp />);
    await completeWorkout();
    const after = Date.now();

    const ts = new Date(getWorkouts()[0].completed_at).getTime();
    expect(Number.isNaN(ts)).toBe(false);
    expect(ts).toBeGreaterThanOrEqual(before);
    expect(ts).toBeLessThanOrEqual(after);
  });

  test('duration falls back to 60 when timer has not advanced', async () => {
    seedUser();
    render(<HyAthApp />);
    await completeWorkout();

    // timerSeconds starts at 0 → elapsedSeconds || 60 → 60
    expect(getWorkouts()[0].duration).toBe(60);
  });

  test('finishing twice does not create a second record', async () => {
    seedUser();
    render(<HyAthApp />);
    await completeWorkout();

    // celebration screen replaces the card — Finish button is gone
    expect(screen.queryByRole('button', { name: /finish/i })).not.toBeInTheDocument();
    expect(getWorkouts()).toHaveLength(1);
  });

  test('new record appends to existing workouts (not overwrites)', async () => {
    const past = {
      user_id: TEST_USER.id, activity: 'running',
      title: 'afternoon pace run', completed_at: '2024-01-01T14:00:00.000Z', duration: 60,
    };
    localStorage.setItem('hyath_workouts', JSON.stringify([past]));

    seedUser();
    render(<HyAthApp />);
    await completeWorkout();

    expect(getWorkouts()).toHaveLength(2);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 2. Timer-based duration
//    Activate fake timers AFTER the home screen loads so findByRole
//    (which polls via setTimeout) isn't broken by fake timers.
// ─────────────────────────────────────────────────────────────────────────────

describe('timer-based duration saved on finish', () => {
  test('duration equals elapsed seconds from the live timer', async () => {
    seedUser();
    render(<HyAthApp />);

    // Wait for home screen with real timers still active
    await screen.findByRole('button', { name: /start/i });

    // Activate fake timers now — component is fully loaded
    jest.useFakeTimers();

    fireEvent.click(screen.getByRole('button', { name: /start/i }));

    // Advance the interval by 45 seconds
    act(() => jest.advanceTimersByTime(45_000));

    fireEvent.click(screen.getByRole('button', { name: /finish/i }));

    // Flush the async handleFinishWorkout (supabaseRequest returns null immediately)
    await act(async () => {});

    expect(getWorkouts()[0].duration).toBe(45);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 3. Cross-user isolation
// ─────────────────────────────────────────────────────────────────────────────

describe('cross-user isolation', () => {
  test('other users\' workouts are preserved and not overwritten', async () => {
    const otherWorkout = {
      user_id: 'user_other_999', activity: 'yoga',
      title: 'evening wind-down', completed_at: new Date().toISOString(), duration: 60,
    };
    localStorage.setItem('hyath_workouts', JSON.stringify([otherWorkout]));

    seedUser();
    render(<HyAthApp />);
    await completeWorkout();

    const all = getWorkouts();
    expect(all.filter(w => w.user_id === TEST_USER.id)).toHaveLength(1);
    expect(all.filter(w => w.user_id === 'user_other_999')).toHaveLength(1);
  });

  test('total record count is cumulative across sessions', async () => {
    const prior = [
      { user_id: TEST_USER.id, activity: 'gym', title: 'morning', completed_at: '2024-01-01T08:00:00.000Z', duration: 60 },
      { user_id: TEST_USER.id, activity: 'running', title: 'evening', completed_at: '2024-01-02T18:00:00.000Z', duration: 60 },
    ];
    localStorage.setItem('hyath_workouts', JSON.stringify(prior));

    seedUser();
    render(<HyAthApp />);
    await completeWorkout();

    expect(getWorkouts()).toHaveLength(3);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 4. Supabase POST — payload and headers
//    Bypasses the supabaseRequest URL guard by setting process.env at test time
//    (Jest reads process.env dynamically; these are not inlined by Webpack).
//    fetch is spied on so jest.restoreAllMocks() cleans up automatically.
// ─────────────────────────────────────────────────────────────────────────────

describe('Supabase workouts POST', () => {
  const FAKE_URL = 'https://test.supabase.co';
  const FAKE_KEY = 'test-anon-key';

  beforeEach(() => {
    process.env.REACT_APP_SUPABASE_URL = FAKE_URL;
    process.env.REACT_APP_SUPABASE_ANON_KEY = FAKE_KEY;
    jest.spyOn(global, 'fetch').mockImplementation(async () => ({
      ok: true,
      status: 200,
      json: async () => [],
    }));
  });

  afterEach(() => {
    delete process.env.REACT_APP_SUPABASE_URL;
    delete process.env.REACT_APP_SUPABASE_ANON_KEY;
    // fetch spy is restored by global afterEach's jest.restoreAllMocks()
  });

  const workoutPost = () =>
    global.fetch.mock.calls.find(
      ([url, opts]) => url.includes('/workouts') && opts?.method === 'POST'
    );

  test('POSTs to the Supabase /workouts endpoint', async () => {
    seedUser();
    render(<HyAthApp />);
    await completeWorkout();

    expect(workoutPost()).toBeDefined();
  });

  test('POST body has all five required fields', async () => {
    seedUser();
    render(<HyAthApp />);
    await completeWorkout();

    const body = JSON.parse(workoutPost()[1].body);
    ['user_id', 'activity', 'title', 'completed_at', 'duration'].forEach(field =>
      expect(body).toHaveProperty(field)
    );
  });

  test('POST body user_id matches the logged-in user', async () => {
    seedUser();
    render(<HyAthApp />);
    await completeWorkout();

    expect(JSON.parse(workoutPost()[1].body).user_id).toBe(TEST_USER.id);
  });

  test('POST body activity is one of the user\'s activities', async () => {
    seedUser();
    render(<HyAthApp />);
    await completeWorkout();

    expect(TEST_USER.activities).toContain(JSON.parse(workoutPost()[1].body).activity);
  });

  test('POST body completed_at is a valid ISO 8601 timestamp', async () => {
    seedUser();
    render(<HyAthApp />);
    await completeWorkout();

    const { completed_at } = JSON.parse(workoutPost()[1].body);
    expect(new Date(completed_at).toISOString()).toBe(completed_at);
  });

  test('POST request includes Authorization and apikey headers', async () => {
    seedUser();
    render(<HyAthApp />);
    await completeWorkout();

    const { headers } = workoutPost()[1];
    expect(headers['Authorization']).toBe(`Bearer ${FAKE_KEY}`);
    expect(headers['apikey']).toBe(FAKE_KEY);
  });

  test('no POST to Supabase when URL is not configured', async () => {
    delete process.env.REACT_APP_SUPABASE_URL; // remove what beforeEach set

    seedUser();
    render(<HyAthApp />);
    await completeWorkout();

    expect(workoutPost()).toBeUndefined();
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 5. Already-done detection (integration)
// ─────────────────────────────────────────────────────────────────────────────

describe('already-done detection after returning home', () => {
  const goBackHome = async () => {
    fireEvent.click(await screen.findByRole('button', { name: /back to home/i }));
  };

  test('shows acknowledgement banner after completing and returning home', async () => {
    seedUser();
    render(<HyAthApp />);
    await completeWorkout();
    await goBackHome();

    expect(await screen.findByText(/all caught up/i)).toBeInTheDocument();
  });

  test('shows bonus workout card when user has multiple activities', async () => {
    seedUser(); // ['gym', 'running'] — one done, one appears as bonus
    render(<HyAthApp />);
    await completeWorkout();
    await goBackHome();

    expect(await screen.findByText(/bonus workout/i)).toBeInTheDocument();
  });

  test('no bonus card when user has only one activity', async () => {
    seedUser({ ...TEST_USER, activities: ['yoga'], goals: { yoga: ['practice 3x/week'] } });
    render(<HyAthApp />);
    await completeWorkout();
    await goBackHome();

    await screen.findByText(/all caught up/i);
    expect(screen.queryByText(/bonus workout/i)).not.toBeInTheDocument();
  });
});
