import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Heart, User, Lock, Clock, TrendingUp, Coffee, Zap, Play, LogOut } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

const HyAthApp = () => {
  const [currentScreen, setCurrentScreen] = useState('register');
  const [userData, setUserData] = useState({
    username: '',
    password: '',
    name: '',
    age: '',
    gender: '',
    height: '',
    weight: '',
    activities: [],
    goals: {}
  });
  const [confirmPassword, setConfirmPassword] = useState('');
  const [onboardingStep, setOnboardingStep] = useState(1);
  const [workoutStarted, setWorkoutStarted] = useState(false);
  const [workoutCompleted, setWorkoutCompleted] = useState(false);
  const [recoveryFilter, setRecoveryFilter] = useState('short');
  const [recoveryVideos, setRecoveryVideos] = useState([]);
  const [loadingVideos, setLoadingVideos] = useState(false);
  const [currentUserId, setCurrentUserId] = useState(null);
  const [error, setError] = useState('');
  const [loginMode, setLoginMode] = useState(true);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const timerRef = useRef(null);
  const [bonusWorkoutStarted, setBonusWorkoutStarted] = useState(false);
  const [lastCompletedWorkout, setLastCompletedWorkout] = useState(null);
  const [workoutNotes, setWorkoutNotes] = useState('');
  const [notesPreview, setNotesPreview] = useState(false);

  const YOUTUBE_API_KEY = process.env.REACT_APP_YOUTUBE_API_KEY || 'YOUR_YOUTUBE_API_KEY_HERE';
  const SUPABASE_URL = process.env.REACT_APP_SUPABASE_URL || 'YOUR_SUPABASE_URL_HERE';
  const SUPABASE_ANON_KEY = process.env.REACT_APP_SUPABASE_ANON_KEY || 'YOUR_SUPABASE_ANON_KEY_HERE';

  // ─── static data ─────────────────────────────────────────────────────────────

  const activities = [
    { id: 'gym', name: 'gym', icon: '🏋️' },
    { id: 'running', name: 'running', icon: '🏃' },
    { id: 'cycling', name: 'cycling', icon: '🚴' },
    { id: 'swimming', name: 'swimming', icon: '🏊' },
    { id: 'sports', name: 'sports', icon: '⚽' },
    { id: 'yoga', name: 'yoga', icon: '🧘' }
  ];

  const goalOptions = {
    gym: ['build muscle', 'get stronger', 'improve endurance', 'hit the gym 3x/week', 'hit the gym 4x/week'],
    running: ['run 5k', 'run 10k', 'improve pace to 5:30/km', 'run 2x/week', 'run 3x/week'],
    yoga: ['feel calmer', 'improve flexibility', 'practice 2x/week', 'practice 3x/week'],
    cycling: ['cycle 20km', 'improve stamina', 'cycle 2x/week', 'cycle 3x/week'],
    swimming: ['swim 1km', 'improve technique', 'swim 2x/week', 'swim 3x/week'],
    sports: ['play weekly', 'improve skills', 'join a team', 'practice 2x/week']
  };

  const athleteQuotes = [
    { quote: "the only way to prove that you're a good sport is to lose", author: "ernie banks", note: "resilience builds champions" },
    { quote: "champions keep playing until they get it right", author: "billie jean king", note: "consistency over perfection" },
    { quote: "i've missed more than 9,000 shots in my career. i've lost almost 300 games. i've failed over and over and that is why i succeed", author: "michael jordan", note: "failure is the foundation" },
    { quote: "hard days are the best because that's when champions are made", author: "gabrielle douglas", note: "embrace the grind" },
    { quote: "the mind is everything. what you think you become", author: "muhammad ali", note: "train your mind first" },
    { quote: "you don't have to be great to start, but you have to start to be great", author: "zig ziglar", note: "see you at the top" },
    { quote: "no matter how many goals you have achieved, you must set your sights on a higher one", author: "jessica savitch", note: "always reach further" },
    { quote: "someone will always be faster, stronger, more talented — but no one can stop you from being prepared", author: "eliud kipchoge", note: "preparation is everything" },
    { quote: "i don't count my sit-ups. i only start counting when it starts hurting", author: "muhammad ali", note: "push past the pain" },
    { quote: "the difference between the impossible and the possible lies in a person's determination", author: "tommy lasorda", note: "determination over talent" }
  ];

  const workoutTitles = {
    gym: {
      morning: 'early morning iron session',
      afternoon: 'midday strength builder',
      evening: 'pumped evening gym sesh',
      night: 'late night iron therapy'
    },
    running: {
      morning: 'sunrise speed work',
      afternoon: 'afternoon pace run',
      evening: 'golden hour flow',
      night: 'moonlight miles'
    },
    cycling: {
      morning: 'early morning ride',
      afternoon: 'midday spin session',
      evening: 'sunset pedal push',
      night: 'night rider session'
    },
    swimming: {
      morning: 'morning pool therapy',
      afternoon: 'afternoon lap session',
      evening: 'evening water flow',
      night: 'night swim session'
    },
    sports: {
      morning: 'morning game time',
      afternoon: 'afternoon match prep',
      evening: 'evening play session',
      night: 'night practice'
    },
    yoga: {
      morning: 'sunrise flow',
      afternoon: 'midday mindfulness',
      evening: 'evening wind-down',
      night: 'late night calm down'
    }
  };

  // activity-specific snacks
  const snacksByActivity = {
    gym: {
      pre: [
        { name: 'banana with almond butter', time: '2 mins', ingredients: ['1 banana', '1 tbsp almond butter'] },
        { name: 'rice cakes with peanut butter', time: '1 min', ingredients: ['2 rice cakes', '2 tbsp peanut butter'] },
        { name: 'greek yogurt with honey', time: '1 min', ingredients: ['1 cup greek yogurt', '1 tsp honey'] }
      ],
      post: [
        { name: 'protein smoothie', time: '3 mins', ingredients: ['1 scoop protein powder', '1 banana', '1 cup milk'] },
        { name: 'cottage cheese with fruit', time: '1 min', ingredients: ['½ cup cottage cheese', 'handful of berries'] },
        { name: 'eggs on toast', time: '5 mins', ingredients: ['2 eggs', '1 slice wholegrain toast'] }
      ]
    },
    running: {
      pre: [
        { name: 'banana', time: '0 mins', ingredients: ['1 ripe banana'] },
        { name: 'dates with almonds', time: '1 min', ingredients: ['3–4 medjool dates', '10 almonds'] },
        { name: 'oat energy ball', time: '2 mins', ingredients: ['2 tbsp oats', '1 tbsp peanut butter', '1 tsp honey'] }
      ],
      post: [
        { name: 'chocolate milk', time: '0 mins', ingredients: ['1 cup chocolate milk'] },
        { name: 'avocado toast', time: '3 mins', ingredients: ['1 slice bread', '½ avocado', 'pinch of salt'] },
        { name: 'protein smoothie', time: '3 mins', ingredients: ['1 scoop protein powder', '1 banana', '1 cup milk'] }
      ]
    },
    yoga: {
      pre: [
        { name: 'fruit and nuts', time: '1 min', ingredients: ['small handful of mixed nuts', '1 piece of fruit'] },
        { name: 'green tea with honey', time: '2 mins', ingredients: ['1 cup green tea', '1 tsp honey'] },
        { name: 'half banana', time: '0 mins', ingredients: ['½ banana'] }
      ],
      post: [
        { name: 'warm lemon water', time: '1 min', ingredients: ['1 cup warm water', 'juice of ½ lemon'] },
        { name: 'banana with almond butter', time: '2 mins', ingredients: ['1 banana', '1 tbsp almond butter'] },
        { name: 'greek yogurt with honey', time: '1 min', ingredients: ['1 cup greek yogurt', '1 tsp honey'] }
      ]
    },
    cycling: {
      pre: [
        { name: 'banana with peanut butter', time: '2 mins', ingredients: ['1 banana', '1 tbsp peanut butter'] },
        { name: 'granola bar', time: '0 mins', ingredients: ['1 granola or oat bar'] },
        { name: 'dates', time: '0 mins', ingredients: ['4–5 medjool dates'] }
      ],
      post: [
        { name: 'protein smoothie', time: '3 mins', ingredients: ['1 scoop protein powder', '1 banana', '1 cup milk'] },
        { name: 'rice cakes with peanut butter', time: '1 min', ingredients: ['2 rice cakes', '2 tbsp peanut butter'] },
        { name: 'greek yogurt with berries', time: '1 min', ingredients: ['1 cup greek yogurt', 'handful of berries'] }
      ]
    },
    swimming: {
      pre: [
        { name: 'oats with banana', time: '3 mins', ingredients: ['½ cup oats (microwaved)', '½ banana'] },
        { name: 'toast with jam', time: '1 min', ingredients: ['1 slice toast', '1 tsp jam'] },
        { name: 'apple with peanut butter', time: '1 min', ingredients: ['1 apple', '1 tbsp peanut butter'] }
      ],
      post: [
        { name: 'tuna on crackers', time: '2 mins', ingredients: ['1 small can tuna', '4–5 crackers'] },
        { name: 'eggs on toast', time: '5 mins', ingredients: ['2 eggs', '1 slice wholegrain toast'] },
        { name: 'protein smoothie', time: '3 mins', ingredients: ['1 scoop protein powder', '1 banana', '1 cup milk'] }
      ]
    },
    sports: {
      pre: [
        { name: 'banana', time: '0 mins', ingredients: ['1 banana'] },
        { name: 'rice cakes with honey', time: '1 min', ingredients: ['2 rice cakes', '1 tsp honey'] },
        { name: 'dates with nuts', time: '1 min', ingredients: ['3–4 dates', 'handful of almonds'] }
      ],
      post: [
        { name: 'chocolate milk', time: '0 mins', ingredients: ['1 cup chocolate milk'] },
        { name: 'peanut butter toast', time: '2 mins', ingredients: ['1 slice toast', '2 tbsp peanut butter'] },
        { name: 'protein smoothie', time: '3 mins', ingredients: ['1 scoop protein powder', '1 banana', '1 cup milk'] }
      ]
    }
  };

  // ─── helpers ─────────────────────────────────────────────────────────────────

  const getTimePeriod = () => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) return 'morning';
    if (hour >= 12 && hour < 17) return 'afternoon';
    if (hour >= 17 && hour < 21) return 'evening';
    return 'night';
  };

  const getTodaysWorkout = () => {
    if (!userData.activities || userData.activities.length === 0) {
      return { activity: 'yoga', activityId: 'yoga', title: 'late night calm down', time: 'night', duration: 60 };
    }
    const timePeriod = getTimePeriod();
    const dayOfWeek = new Date().getDay();
    const activityIndex = dayOfWeek % userData.activities.length;
    const selectedActivityId = userData.activities[activityIndex];
    const activityObj = activities.find(a => a.id === selectedActivityId);
    const title = workoutTitles[selectedActivityId]?.[timePeriod] || `${timePeriod} ${activityObj?.name || selectedActivityId}`;
    return {
      activity: activityObj?.name || selectedActivityId,
      activityId: selectedActivityId,
      title,
      time: timePeriod,
      duration: 60
    };
  };

  // returns the Monday of the current week
  const getWeekStart = () => {
    const today = new Date();
    const day = today.getDay(); // 0=Sun
    const diff = day === 0 ? -6 : 1 - day;
    const monday = new Date(today);
    monday.setDate(today.getDate() + diff);
    monday.setHours(0, 0, 0, 0);
    return monday;
  };

  const getThisWeekWorkouts = () => {
    const workouts = JSON.parse(localStorage.getItem('hyath_workouts') || '[]');
    const weekStart = getWeekStart();
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 7);
    return workouts.filter(w => {
      const d = new Date(w.completed_at);
      return d >= weekStart && d < weekEnd && w.user_id === currentUserId;
    });
  };

  const getWeeklyGoalProgress = (activityId) => {
    const goals = userData.goals?.[activityId] || [];
    let target = 3; // sensible default
    for (const g of goals) {
      const match = g.match(/(\d+)x\/week/);
      if (match) { target = parseInt(match[1], 10); break; }
    }
    const completed = getThisWeekWorkouts().filter(w => w.activity === activityId).length;
    return { completed, target };
  };

  const getTodaysQuote = () => {
    const dayOfYear = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0)) / 86400000);
    return athleteQuotes[dayOfYear % athleteQuotes.length];
  };

  const getSnacks = (activityId) => {
    const pool = snacksByActivity[activityId] || snacksByActivity.gym;
    const dayOfWeek = new Date().getDay();
    return {
      pre: pool.pre[dayOfWeek % pool.pre.length],
      post: pool.post[dayOfWeek % pool.post.length]
    };
  };

  const isTodayActivityDone = (activityId) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    return getThisWeekWorkouts().some(w =>
      w.activity === activityId &&
      new Date(w.completed_at) >= today &&
      new Date(w.completed_at) < tomorrow
    );
  };

  const getAlternateWorkout = () => {
    const notDone = (userData.activities || []).filter(actId => !isTodayActivityDone(actId));
    if (notDone.length === 0) return null;
    const actId = notDone[0];
    const activityObj = activities.find(a => a.id === actId);
    const timePeriod = getTimePeriod();
    const title = workoutTitles[actId]?.[timePeriod] || `${timePeriod} ${activityObj?.name || actId}`;
    return { activity: activityObj?.name || actId, activityId: actId, title, time: timePeriod, duration: 60 };
  };

  const formatTimer = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const getTodayDuration = (activityId) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    return getThisWeekWorkouts()
      .filter(w => w.activity === activityId && new Date(w.completed_at) >= today && new Date(w.completed_at) < tomorrow)
      .reduce((sum, w) => sum + (w.duration || 0), 0);
  };

  const formatDuration = (seconds) => {
    if (!seconds) return null;
    const totalMins = Math.floor(seconds / 60);
    if (totalMins === 0) return `${seconds}s`;
    const h = Math.floor(totalMins / 60);
    const m = totalMins % 60;
    if (h > 0) return m > 0 ? `${h}h ${m}m` : `${h}h`;
    return `${totalMins} min${totalMins !== 1 ? 's' : ''}`;
  };

  // ─── supabase ─────────────────────────────────────────────────────────────────

  const supabaseRequest = async (endpoint, options = {}) => {
    if (SUPABASE_URL === 'YOUR_SUPABASE_URL_HERE') return null;
    try {
      const response = await fetch(`${SUPABASE_URL}/rest/v1/${endpoint}`, {
        ...options,
        headers: {
          'apikey': SUPABASE_ANON_KEY,
          'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
          'Prefer': 'return=representation',
          ...options.headers
        }
      });
      if (!response.ok) throw new Error('supabase request failed');
      return await response.json();
    } catch (err) {
      console.error('supabase error:', err);
      return null;
    }
  };

  // ─── lifecycle ────────────────────────────────────────────────────────────────

  useEffect(() => {
    const loadUserData = async () => {
      const savedUserId = localStorage.getItem('hyath_user_id');
      if (!savedUserId) return;
      setCurrentUserId(savedUserId);

      // try supabase first
      const data = await supabaseRequest(`users?id=eq.${savedUserId}`);
      if (data && data[0]) {
        setUserData(data[0]);
        setCurrentScreen('home');
        return;
      }

      // fall back to localStorage session
      const savedData = localStorage.getItem('hyath_user_data');
      if (savedData) {
        const parsed = JSON.parse(savedData);
        setUserData(parsed);
        if (parsed.activities && parsed.activities.length > 0) {
          setCurrentScreen('home');
        } else {
          setCurrentScreen('onboarding');
        }
      }
    };
    loadUserData();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (currentScreen === 'home') {
      fetchYouTubeVideos(recoveryFilter);
    }
  }, [recoveryFilter, currentScreen]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (currentUserId) {
      const saved = localStorage.getItem(`hyath_notes_${currentUserId}`);
      if (saved !== null) setWorkoutNotes(saved);
    }
  }, [currentUserId]);

  // ─── youtube ──────────────────────────────────────────────────────────────────

  const fetchYouTubeVideos = async (duration) => {
    const todaysWorkout = getTodaysWorkout();

    // mock fallback when no API key
    if (YOUTUBE_API_KEY === 'YOUR_YOUTUBE_API_KEY_HERE') {
      const mockVideos = {
        short: [
          { id: '1', title: '10 minute morning yoga recovery', duration: '10 mins', thumbnail: '' },
          { id: '2', title: '5 minute full body stretch', duration: '5 mins', thumbnail: '' },
          { id: '3', title: '8 minute flexibility flow', duration: '8 mins', thumbnail: '' }
        ],
        medium: [
          { id: '4', title: '15 minute recovery flow', duration: '15 mins', thumbnail: '' },
          { id: '5', title: '20 minute gentle stretch', duration: '20 mins', thumbnail: '' }
        ],
        long: [
          { id: '6', title: '30 minute restorative yoga', duration: '30 mins', thumbnail: '' },
          { id: '7', title: '45 minute deep stretch', duration: '45 mins', thumbnail: '' }
        ]
      };
      setRecoveryVideos(mockVideos[duration] || []);
      return;
    }

    setLoadingVideos(true);
    try {
      const genderTag = userData.gender ? userData.gender + ' ' : '';
      const activityTag = todaysWorkout.activity;
      const queryMap = {
        short: `${genderTag}${activityTag} recovery stretch 5 to 10 minutes`,
        medium: `${genderTag}${activityTag} recovery yoga 15 to 20 minutes`,
        long: `${genderTag}${activityTag} recovery stretch 30 minutes`
      };

      const response = await fetch(
        `https://www.googleapis.com/youtube/v3/search?part=snippet&maxResults=6&q=${encodeURIComponent(queryMap[duration])}&type=video&videoDuration=${duration}&key=${YOUTUBE_API_KEY}`
      );
      if (!response.ok) throw new Error('youtube api request failed');

      const data = await response.json();
      const videos = data.items.map(item => ({
        id: item.id.videoId,
        title: item.snippet.title,
        thumbnail: item.snippet.thumbnails.medium.url,
        channelTitle: item.snippet.channelTitle,
        url: `https://www.youtube.com/watch?v=${item.id.videoId}`
      }));
      setRecoveryVideos(videos);
    } catch (err) {
      console.error('youtube api error:', err);
      setError('unable to load videos. please try again later.');
    } finally {
      setLoadingVideos(false);
    }
  };

  // ─── auth ─────────────────────────────────────────────────────────────────────

  const handleRegister = async () => {
    if (!userData.username || !userData.password) {
      setError('please fill in all fields');
      return;
    }
    if (userData.password !== confirmPassword) {
      setError('passwords do not match');
      return;
    }

    // duplicate check: supabase
    const existingUsers = await supabaseRequest(`users?username=eq.${userData.username}`);
    if (existingUsers && existingUsers.length > 0) {
      setError('username already exists');
      return;
    }

    // duplicate check: localStorage
    const localUsers = JSON.parse(localStorage.getItem('hyath_all_users') || '[]');
    if (localUsers.find(u => u.username === userData.username)) {
      setError('username already exists');
      return;
    }

    const userId = `user_${Date.now()}`;
    const newUser = {
      id: userId,
      username: userData.username,
      password: userData.password,
      name: '',
      age: null,
      gender: '',
      height: null,
      weight: null,
      activities: [],
      goals: {},
      created_at: new Date().toISOString()
    };

    await supabaseRequest('users', { method: 'POST', body: JSON.stringify(newUser) });

    localStorage.setItem('hyath_user_id', userId);
    localStorage.setItem('hyath_user_data', JSON.stringify(newUser));
    localUsers.push(newUser);
    localStorage.setItem('hyath_all_users', JSON.stringify(localUsers));

    setCurrentUserId(userId);
    setUserData(newUser);
    setCurrentScreen('onboarding');
    setError('');
  };

  const handleLogin = async () => {
    if (!userData.username || !userData.password) {
      setError('please fill in all fields');
      return;
    }

    let foundUser = null;

    // try supabase
    const supabaseUsers = await supabaseRequest(`users?username=eq.${userData.username}`);
    if (supabaseUsers && supabaseUsers.length > 0) {
      const user = supabaseUsers[0];
      if (user.password === userData.password) foundUser = user;
    }

    // fall back to localStorage
    if (!foundUser) {
      const localUsers = JSON.parse(localStorage.getItem('hyath_all_users') || '[]');
      foundUser = localUsers.find(u => u.username === userData.username && u.password === userData.password) || null;
    }

    if (!foundUser) {
      setError('invalid username or password');
      return;
    }

    setCurrentUserId(foundUser.id);
    setUserData(foundUser);
    localStorage.setItem('hyath_user_id', foundUser.id);
    localStorage.setItem('hyath_user_data', JSON.stringify(foundUser));

    if (foundUser.activities && foundUser.activities.length > 0) {
      setCurrentScreen('home');
    } else {
      setCurrentScreen('onboarding');
    }
    setError('');
  };

  const handleLogout = () => {
    clearInterval(timerRef.current);
    timerRef.current = null;
    localStorage.removeItem('hyath_user_id');
    localStorage.removeItem('hyath_user_data');
    setCurrentUserId(null);
    setUserData({ username: '', password: '', name: '', age: '', gender: '', height: '', weight: '', activities: [], goals: {} });
    setConfirmPassword('');
    setWorkoutStarted(false);
    setWorkoutCompleted(false);
    setTimerSeconds(0);
    setBonusWorkoutStarted(false);
    setLastCompletedWorkout(null);
    setCurrentScreen('register');
    setLoginMode(true);
  };

  // ─── onboarding ───────────────────────────────────────────────────────────────

  const toggleActivity = (activityId) => {
    setUserData(prev => ({
      ...prev,
      activities: prev.activities.includes(activityId)
        ? prev.activities.filter(id => id !== activityId)
        : [...prev.activities, activityId]
    }));
  };

  const toggleGoal = (activity, goal) => {
    setUserData(prev => ({
      ...prev,
      goals: {
        ...prev.goals,
        [activity]: prev.goals[activity]?.includes(goal)
          ? prev.goals[activity].filter(g => g !== goal)
          : [...(prev.goals[activity] || []), goal]
      }
    }));
  };

  const handleContinue = async () => {
    if (onboardingStep < 3) {
      setOnboardingStep(onboardingStep + 1);
    } else {
      await supabaseRequest(`users?id=eq.${currentUserId}`, {
        method: 'PATCH',
        body: JSON.stringify(userData)
      });
      localStorage.setItem('hyath_user_data', JSON.stringify(userData));
      // sync to local users list
      const localUsers = JSON.parse(localStorage.getItem('hyath_all_users') || '[]');
      const idx = localUsers.findIndex(u => u.id === currentUserId);
      if (idx !== -1) {
        localUsers[idx] = userData;
        localStorage.setItem('hyath_all_users', JSON.stringify(localUsers));
      }
      setCurrentScreen('home');
    }
  };

  // ─── workout ──────────────────────────────────────────────────────────────────

  const handleStartWorkout = () => {
    setWorkoutStarted(true);
    timerRef.current = setInterval(() => setTimerSeconds(s => s + 1), 1000);
  };

  const handleStartBonusWorkout = () => {
    setBonusWorkoutStarted(true);
    timerRef.current = setInterval(() => setTimerSeconds(s => s + 1), 1000);
  };

  const handleFinishWorkout = async (workout, elapsedSeconds) => {
    clearInterval(timerRef.current);
    timerRef.current = null;

    const record = {
      user_id: currentUserId,
      activity: workout.activityId,
      title: workout.title,
      completed_at: new Date().toISOString(),
      duration: elapsedSeconds || 60
    };

    await supabaseRequest('workouts', { method: 'POST', body: JSON.stringify(record) });

    const workouts = JSON.parse(localStorage.getItem('hyath_workouts') || '[]');
    workouts.push(record);
    localStorage.setItem('hyath_workouts', JSON.stringify(workouts));

    setTimerSeconds(0);
    setLastCompletedWorkout(workout);
    setWorkoutCompleted(true);
  };

  const handleCancelWorkout = (isBonus = false) => {
    clearInterval(timerRef.current);
    timerRef.current = null;
    setTimerSeconds(0);
    if (isBonus) {
      setBonusWorkoutStarted(false);
    } else {
      setWorkoutStarted(false);
    }
  };

  // ─── weekly calendar component ────────────────────────────────────────────────

  const WeeklyCalendar = () => {
    const weekStart = getWeekStart();
    const thisWeekWorkouts = getThisWeekWorkouts();
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const isMonday = today.getDay() === 1;
    const hasWorkedOutThisWeek = thisWeekWorkouts.length > 0;

    if (!isMonday && !hasWorkedOutThisWeek) return null;

    const dayLabels = ['m', 't', 'w', 't', 'f', 's', 's'];

    return (
      <div className="bg-white rounded-3xl p-6 mb-6">
        <p className="text-sm text-gray-500 mb-4">this week</p>
        <div className="flex justify-between">
          {dayLabels.map((label, i) => {
            const dayDate = new Date(weekStart);
            dayDate.setDate(weekStart.getDate() + i);
            const isToday = dayDate.getTime() === today.getTime();
            const dayWorkout = thisWeekWorkouts.find(w => {
              const d = new Date(w.completed_at);
              d.setHours(0, 0, 0, 0);
              return d.getTime() === dayDate.getTime();
            });
            const activityObj = dayWorkout ? activities.find(a => a.id === dayWorkout.activity) : null;

            return (
              <div key={i} className="flex flex-col items-center gap-1">
                <span className="text-xs text-gray-400">{label}</span>
                <div className={`w-10 h-10 rounded-full flex items-center justify-center text-base
                  ${dayWorkout
                    ? 'bg-lime-400 text-black'
                    : isToday
                    ? 'border-2 border-lime-400 text-black'
                    : 'bg-gray-100 text-gray-400'}`}
                >
                  {dayWorkout ? (activityObj?.icon || '✓') : (isToday ? '·' : '')}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  // ─── screens ──────────────────────────────────────────────────────────────────

  if (currentScreen === 'register') {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <h1 className="text-5xl font-bold italic mb-2">hyath<span style={{ color: '#a3e635' }}>.</span></h1>
            <p className="text-gray-600">train like a hybrid athlete</p>
          </div>

          {error && <div className="bg-red-50 text-red-600 p-4 rounded-2xl mb-4 text-sm">{error}</div>}

          <div className="bg-white rounded-3xl shadow-sm p-8">
            <h2 className="text-2xl font-semibold mb-6">{loginMode ? 'login' : 'register'}</h2>

            <div className="mb-4">
              <label className="block text-sm mb-2">username</label>
              <div className="relative">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="text"
                  placeholder="choose username"
                  className="w-full pl-12 pr-4 py-4 border border-gray-200 rounded-2xl focus:outline-none focus:border-gray-400"
                  value={userData.username}
                  onChange={(e) => setUserData({ ...userData, username: e.target.value })}
                />
              </div>
            </div>

            <div className="mb-4">
              <label className="block text-sm mb-2">password</label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="password"
                  placeholder="choose password"
                  autoComplete="new-password"
                  className="w-full pl-12 pr-4 py-4 border border-gray-200 rounded-2xl focus:outline-none focus:border-gray-400"
                  value={userData.password}
                  onChange={(e) => setUserData({ ...userData, password: e.target.value })}
                />
              </div>
            </div>

            {!loginMode && (
              <div className="mb-6">
                <label className="block text-sm mb-2">confirm password</label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input
                    type="password"
                    placeholder="confirm password"
                    autoComplete="new-password"
                    className="w-full pl-12 pr-4 py-4 border border-gray-200 rounded-2xl focus:outline-none focus:border-gray-400"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                </div>
              </div>
            )}

            <button
              onClick={loginMode ? handleLogin : handleRegister}
              className="w-full bg-black text-white py-4 rounded-2xl font-medium hover:bg-gray-900 transition"
            >
              {loginMode ? 'login' : 'register'}
            </button>

            <p className="text-center mt-6 text-sm">
              {loginMode ? "don't have an account? " : 'already have an account? '}
              <button onClick={() => { setLoginMode(!loginMode); setError(''); }} className="underline font-medium">
                {loginMode ? 'register' : 'login'}
              </button>
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (currentScreen === 'onboarding') {
    if (onboardingStep === 1) {
      return (
        <div className="min-h-screen bg-gray-50 p-4 py-8">
          <div className="max-w-4xl mx-auto">
            <h1 className="text-4xl font-bold mb-2">let's get you started</h1>
            <p className="text-gray-500 mb-8">step 1 of 3</p>
            <div className="bg-white rounded-3xl shadow-sm p-8">
              <h2 className="text-2xl font-semibold mb-6">about you</h2>
              <div className="mb-4">
                <label className="block text-sm mb-2">name</label>
                <input type="text" placeholder="your name" className="w-full px-4 py-4 border border-gray-200 rounded-2xl focus:outline-none focus:border-gray-400" value={userData.name} onChange={(e) => setUserData({ ...userData, name: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-sm mb-2">age</label>
                  <input type="number" placeholder="25" className="w-full px-4 py-4 border border-gray-200 rounded-2xl focus:outline-none focus:border-gray-400" value={userData.age} onChange={(e) => setUserData({ ...userData, age: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm mb-2">gender</label>
                  <select className="w-full px-4 py-4 border border-gray-200 rounded-2xl focus:outline-none focus:border-gray-400 appearance-none bg-white" value={userData.gender} onChange={(e) => setUserData({ ...userData, gender: e.target.value })}>
                    <option value="">select</option>
                    <option value="male">male</option>
                    <option value="female">female</option>
                    <option value="other">other</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4 mb-8">
                <div>
                  <label className="block text-sm mb-2">height (cm)</label>
                  <input type="number" placeholder="170" autoComplete="off" readOnly onFocus={(e) => e.target.removeAttribute('readOnly')} className="w-full px-4 py-4 border border-gray-200 rounded-2xl focus:outline-none focus:border-gray-400" value={userData.height} onChange={(e) => setUserData({ ...userData, height: e.target.value })} />
                </div>
                <div>
                  <label className="block text-sm mb-2">weight (kg)</label>
                  <input type="number" placeholder="70" autoComplete="off" readOnly onFocus={(e) => e.target.removeAttribute('readOnly')} className="w-full px-4 py-4 border border-gray-200 rounded-2xl focus:outline-none focus:border-gray-400" value={userData.weight} onChange={(e) => setUserData({ ...userData, weight: e.target.value })} />
                </div>
              </div>
              <button onClick={handleContinue} className="w-full bg-black text-white py-4 rounded-2xl font-medium hover:bg-gray-900 transition">continue</button>
            </div>
          </div>
        </div>
      );
    }

    if (onboardingStep === 2) {
      return (
        <div className="min-h-screen bg-gray-50 p-4 py-8">
          <div className="max-w-4xl mx-auto">
            <h1 className="text-4xl font-bold mb-2">let's get you started</h1>
            <p className="text-gray-500 mb-8">step 2 of 3</p>
            <div className="bg-white rounded-3xl shadow-sm p-8">
              <h2 className="text-2xl font-semibold mb-2">your activities</h2>
              <p className="text-gray-500 mb-6">select all that apply</p>
              <div className="grid grid-cols-2 gap-4 mb-8">
                {activities.map(activity => (
                  <button
                    key={activity.id}
                    onClick={() => toggleActivity(activity.id)}
                    className={`p-8 rounded-2xl border-2 transition ${userData.activities.includes(activity.id) ? 'border-black bg-white' : 'border-gray-200 bg-white hover:border-gray-300'}`}
                  >
                    <div className="text-4xl mb-2">{activity.icon}</div>
                    <div className="font-medium">{activity.name}</div>
                  </button>
                ))}
              </div>
              <button onClick={handleContinue} className="w-full bg-black text-white py-4 rounded-2xl font-medium hover:bg-gray-900 transition">continue</button>
            </div>
          </div>
        </div>
      );
    }

    if (onboardingStep === 3) {
      return (
        <div className="min-h-screen bg-gray-50 p-4 py-8">
          <div className="max-w-4xl mx-auto">
            <h1 className="text-4xl font-bold mb-2">let's get you started</h1>
            <p className="text-gray-500 mb-8">step 3 of 3</p>
            <div className="bg-white rounded-3xl shadow-sm p-8">
              <h2 className="text-2xl font-semibold mb-2">your goals</h2>
              <p className="text-gray-500 mb-6">set goals for each activity</p>
              <div className="space-y-8 mb-8">
                {userData.activities.map(activityId => {
                  const activity = activities.find(a => a.id === activityId);
                  return (
                    <div key={activityId}>
                      <h3 className="font-medium mb-4">{activity?.name}</h3>
                      <div className="space-y-3">
                        {goalOptions[activityId]?.map(goal => (
                          <button
                            key={goal}
                            onClick={() => toggleGoal(activityId, goal)}
                            className={`w-full p-4 rounded-2xl border text-left transition ${userData.goals[activityId]?.includes(goal) ? 'border-black bg-gray-50' : 'border-gray-200 hover:border-gray-300'}`}
                          >
                            {goal}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
              <button onClick={handleContinue} className="w-full bg-black text-white py-4 rounded-2xl font-medium hover:bg-gray-900 transition">complete setup</button>
            </div>
          </div>
        </div>
      );
    }
  }

  if (currentScreen === 'home') {
    const todaysWorkout = getTodaysWorkout();
    const { completed, target } = getWeeklyGoalProgress(todaysWorkout.activityId);
    const todaysQuote = getTodaysQuote();
    const snacks = getSnacks(todaysWorkout.activityId);

    // post-workout congratulations screen
    if (workoutCompleted) {
      const celebWorkout = lastCompletedWorkout || todaysWorkout;
      const { completed: celebCompleted, target: celebTarget } = getWeeklyGoalProgress(celebWorkout.activityId);
      return (
        <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
          <Confetti />
          <div className="max-w-2xl w-full text-center" style={{ position: 'relative', zIndex: 60 }}>
            <div className="text-6xl mb-6">🎉</div>
            <h1 className="text-4xl font-bold mb-4">amazing work!</h1>
            <p className="text-xl text-gray-600 mb-4">
              you've completed your {celebWorkout.title}
            </p>
            <p className="text-lg mb-8">
              this brings you to <span className="font-bold">{celebCompleted}/{celebTarget}x</span> {celebWorkout.activity} this week
            </p>
            <button
              onClick={() => {
                clearInterval(timerRef.current);
                timerRef.current = null;
                setWorkoutCompleted(false);
                setWorkoutStarted(false);
                setBonusWorkoutStarted(false);
                setTimerSeconds(0);
                setLastCompletedWorkout(null);
              }}
              className="bg-black text-white px-8 py-4 rounded-2xl font-medium hover:bg-gray-900 transition"
            >
              back to home
            </button>
          </div>
        </div>
      );
    }

    const primaryDoneToday = isTodayActivityDone(todaysWorkout.activityId);
    const alternateWorkout = primaryDoneToday ? getAlternateWorkout() : null;
    const allDoneToday = primaryDoneToday && (userData.activities || []).every(id => isTodayActivityDone(id));

    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-4xl mx-auto p-4 py-8">

          {/* header */}
          <div className="flex justify-between items-start mb-8">
            <div>
              <h1 className="text-3xl font-bold italic">hyath<span style={{ color: '#a3e635' }}>.</span></h1>
              <p className="text-gray-600">hey {userData.name || 'there'}</p>
            </div>
            <button onClick={handleLogout} className="flex items-center gap-2 text-sm text-gray-600 hover:text-black transition">
              <LogOut className="w-4 h-4" />
              logout
            </button>
          </div>

          {/* weekly calendar */}
          <WeeklyCalendar />

          {/* today's workout card */}
          {primaryDoneToday ? (
            <>
              <div className="bg-black text-white rounded-3xl p-8 mb-6 text-center">
                <div className="flex justify-center mb-4">
                  <div className="w-14 h-14 rounded-full bg-gray-800 flex items-center justify-center">
                    <TrendingUp className="w-7 h-7" style={{ color: '#a3e635' }} />
                  </div>
                </div>
                <h2 className="text-2xl font-bold mb-3">all caught up!</h2>
                {allDoneToday && (userData.activities || []).length > 1 ? (
                  <div className="text-gray-400 text-sm leading-relaxed space-y-1">
                    {(userData.activities || []).map(actId => {
                      const actObj = activities.find(a => a.id === actId);
                      const dur = formatDuration(getTodayDuration(actId));
                      return (
                        <p key={actId}>
                          <span style={{ color: '#a3e635' }}>✓</span> {actObj?.name}{dur ? ` — ${dur}` : ''}
                        </p>
                      );
                    })}
                    <p className="mt-3">you've done it all today. rest up 💪</p>
                  </div>
                ) : (
                  <p className="text-gray-400 text-sm leading-relaxed">
                    {todaysWorkout.activity}
                    {formatDuration(getTodayDuration(todaysWorkout.activityId)) ? ` — ${formatDuration(getTodayDuration(todaysWorkout.activityId))}` : ''}
                    {' '}done. take some time to recover and come back stronger tomorrow.
                  </p>
                )}
              </div>
              {alternateWorkout && (() => {
                const { completed: bCompleted, target: bTarget } = getWeeklyGoalProgress(alternateWorkout.activityId);
                return (
                  <div className="bg-black text-white rounded-3xl p-8 mb-6">
                    <div className="text-xs text-lime-400 font-medium mb-1 uppercase tracking-wider">bonus workout</div>
                    <div className="text-sm text-gray-400 mb-2">{alternateWorkout.time}</div>
                    <h2 className="text-3xl font-bold mb-4">{alternateWorkout.title}</h2>
                    <div className="text-lg mb-6">{alternateWorkout.activity}</div>
                    <div className="flex items-center gap-6 mb-6 text-sm flex-wrap">
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4" />
                        <span>1 hour</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <TrendingUp className="w-4 h-4" />
                        <span>this will have you at {bCompleted + 1}/{bTarget}x this week</span>
                      </div>
                    </div>
                    {bonusWorkoutStarted && (
                      <div className="text-center mb-4">
                        <span style={{ color: '#a3e635' }} className="text-2xl font-mono">⏱ {formatTimer(timerSeconds)}</span>
                      </div>
                    )}
                    <button
                      onClick={bonusWorkoutStarted
                        ? () => handleFinishWorkout(alternateWorkout, timerSeconds)
                        : handleStartBonusWorkout
                      }
                      style={bonusWorkoutStarted ? { backgroundColor: '#a3e635', color: '#000' } : {}}
                      className={`w-full py-4 rounded-2xl font-medium transition ${bonusWorkoutStarted ? 'hover:opacity-90' : 'bg-white text-black hover:bg-gray-100'}`}
                    >
                      {bonusWorkoutStarted ? 'finish' : 'start'}
                    </button>
                    {bonusWorkoutStarted && (
                      <button
                        onClick={() => handleCancelWorkout(true)}
                        className="w-full text-center text-sm text-gray-500 mt-3 hover:text-gray-400 transition"
                      >
                        cancel workout
                      </button>
                    )}
                  </div>
                );
              })()}
            </>
          ) : (
            <div className="bg-black text-white rounded-3xl p-8 mb-6">
              <div className="text-sm text-gray-400 mb-2">{todaysWorkout.time}</div>
              <h2 className="text-3xl font-bold mb-4">{todaysWorkout.title}</h2>
              <div className="text-lg mb-6">{todaysWorkout.activity}</div>
              <div className="flex items-center gap-6 mb-6 text-sm flex-wrap">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4" />
                  <span>1 hour</span>
                </div>
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-4 h-4" />
                  <span>this 1 hour will have you at {completed + 1}/{target}x this week</span>
                </div>
              </div>
              {workoutStarted && (
                <div className="text-center mb-4">
                  <span style={{ color: '#a3e635' }} className="text-2xl font-mono">⏱ {formatTimer(timerSeconds)}</span>
                </div>
              )}
              <button
                onClick={workoutStarted
                  ? () => handleFinishWorkout(todaysWorkout, timerSeconds)
                  : handleStartWorkout
                }
                style={workoutStarted ? { backgroundColor: '#a3e635', color: '#000' } : {}}
                className={`w-full py-4 rounded-2xl font-medium transition ${workoutStarted ? 'hover:opacity-90' : 'bg-white text-black hover:bg-gray-100'}`}
              >
                {workoutStarted ? 'finish' : 'start'}
              </button>
              {workoutStarted && (
                <button
                  onClick={() => handleCancelWorkout(false)}
                  className="w-full text-center text-sm text-gray-500 mt-3 hover:text-gray-400 transition"
                >
                  cancel workout
                </button>
              )}
            </div>
          )}

          {/* mindset quote */}
          <div className="bg-white rounded-3xl p-6 mb-6">
            <div className="text-4xl mb-4">💭</div>
            <p className="text-lg italic mb-4">"{todaysQuote.quote}"</p>
            <p className="font-medium">— {todaysQuote.author}</p>
            <p className="text-sm text-gray-500 mt-1">{todaysQuote.note}</p>
          </div>

          {/* notes section */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-semibold">notes</h3>
              <div className="flex bg-white rounded-full p-1 gap-1 text-sm">
                <button
                  onClick={() => setNotesPreview(false)}
                  className={`px-4 py-1.5 rounded-full transition ${!notesPreview ? 'bg-black text-white' : 'text-gray-500 hover:text-black'}`}
                >
                  edit
                </button>
                <button
                  onClick={() => setNotesPreview(true)}
                  className={`px-4 py-1.5 rounded-full transition ${notesPreview ? 'bg-black text-white' : 'text-gray-500 hover:text-black'}`}
                >
                  preview
                </button>
              </div>
            </div>
            <div className="bg-white rounded-3xl p-6">
              {notesPreview ? (
                <div className="min-h-[180px] text-sm text-gray-800 leading-relaxed notes-preview">
                  {workoutNotes.trim()
                    ? <ReactMarkdown remarkPlugins={[remarkGfm]}>{workoutNotes}</ReactMarkdown>
                    : <p className="text-gray-400">nothing here yet — switch to edit to add notes.</p>
                  }
                </div>
              ) : (
                <textarea
                  className="w-full min-h-[180px] resize-y text-sm text-gray-800 placeholder-gray-400 focus:outline-none leading-relaxed font-mono"
                  placeholder={"paste or type anything you want to remember\n\n# headings\n**bold**, _italic_, ~~strikethrough~~\n- bullet lists\n- [ ] task lists"}
                  value={workoutNotes}
                  onChange={(e) => {
                    setWorkoutNotes(e.target.value);
                    localStorage.setItem(`hyath_notes_${currentUserId}`, e.target.value);
                  }}
                />
              )}
            </div>
          </div>

          {/* fuel section */}
          <div className="mb-6">
            <h3 className="text-xl font-semibold mb-4">fuel</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-white rounded-3xl p-6">
                <div className="flex items-center gap-2 mb-3">
                  <Coffee className="w-5 h-5" />
                  <h4 className="font-medium">pre-workout</h4>
                </div>
                <h5 className="font-semibold mb-1">{snacks.pre.name}</h5>
                <p className="text-sm text-gray-500 mb-3">{snacks.pre.time} to make</p>
                <ul className="text-sm space-y-1">
                  {snacks.pre.ingredients.map((ing, idx) => <li key={idx}>· {ing}</li>)}
                </ul>
              </div>
              <div className="bg-white rounded-3xl p-6">
                <div className="flex items-center gap-2 mb-3">
                  <Zap className="w-5 h-5" />
                  <h4 className="font-medium">post-workout</h4>
                </div>
                <h5 className="font-semibold mb-1">{snacks.post.name}</h5>
                <p className="text-sm text-gray-500 mb-3">{snacks.post.time} to make</p>
                <ul className="text-sm space-y-1">
                  {snacks.post.ingredients.map((ing, idx) => <li key={idx}>· {ing}</li>)}
                </ul>
              </div>
            </div>
          </div>

          {/* recovery section */}
          <div>
            <h3 className="text-xl font-semibold mb-4">recovery</h3>
            <div className="flex gap-3 mb-4 overflow-x-auto pb-1">
              {[
                { key: 'short', label: 'short (5–10 mins)' },
                { key: 'medium', label: 'medium (10–25 mins)' },
                { key: 'long', label: 'long (>25 mins)' }
              ].map(({ key, label }) => (
                <button
                  key={key}
                  onClick={() => setRecoveryFilter(key)}
                  style={recoveryFilter === key ? { backgroundColor: '#a3e635', color: '#000' } : {}}
                  className={`px-6 py-2 rounded-full text-sm font-medium transition whitespace-nowrap ${recoveryFilter === key ? '' : 'bg-white text-black hover:bg-gray-100'}`}
                >
                  {label}
                </button>
              ))}
            </div>

            {loadingVideos ? (
              <div className="text-center py-12">
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-black"></div>
                <p className="mt-4 text-gray-600">loading videos...</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {recoveryVideos.map((video, idx) => (
                  <a
                    key={video.id || idx}
                    href={video.url || '#'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-white rounded-3xl overflow-hidden hover:shadow-lg transition"
                  >
                    <div className="aspect-video bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center">
                      {video.thumbnail ? (
                        <img src={video.thumbnail} alt={video.title} className="w-full h-full object-cover" />
                      ) : (
                        <Play className="w-12 h-12 text-gray-300" />
                      )}
                    </div>
                    <div className="p-4">
                      <h4 className="font-medium mb-2 line-clamp-2 text-sm">{video.title}</h4>
                      <div className="flex items-center gap-2 text-xs text-gray-500">
                        <Heart className="w-3 h-3" />
                        <span>{video.duration || video.channelTitle}</span>
                      </div>
                    </div>
                  </a>
                ))}
              </div>
            )}
          </div>

        </div>
      </div>
    );
  }

  return null;
};

const Confetti = () => {
  const COLORS = ['#a3e635', '#facc15', '#f97316', '#ec4899', '#60a5fa', '#a78bfa'];
  const pieces = useMemo(() => Array.from({ length: 60 }, (_, i) => ({
    id: i,
    left: `${Math.random() * 100}%`,
    width: `${6 + Math.random() * 6}px`,
    height: `${6 + Math.random() * 6}px`,
    borderRadius: Math.random() > 0.5 ? '50%' : '0',
    backgroundColor: COLORS[Math.floor(Math.random() * COLORS.length)],
    animationDuration: `${2 + Math.random() * 2}s`,
    animationDelay: `${Math.random() * 2}s`,
  })), []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', overflow: 'hidden', zIndex: 50 }}>
      {pieces.map(p => (
        <div
          key={p.id}
          style={{
            position: 'absolute',
            top: '-20px',
            left: p.left,
            width: p.width,
            height: p.height,
            borderRadius: p.borderRadius,
            backgroundColor: p.backgroundColor,
            animation: `confettiFall ${p.animationDuration} ease-in ${p.animationDelay} forwards`,
          }}
        />
      ))}
    </div>
  );
};

export default HyAthApp;
