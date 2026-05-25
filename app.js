/* ═══════════════════════════════════════════════
   FitForge — app.js
   Core logic for personalized fitness plan generation
   with day-by-day scheduling for 30/60/90 days
   ═══════════════════════════════════════════════ */

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}

function init() {
  console.log('FitForge initializing...');
  try {
    initFormStepper();
    initCommitmentSlider();
    initCountUpAnimation();
    initScrollAnimations();
    initSmoothScroll();
    console.log('FitForge initialized successfully');
  } catch (err) {
    console.error('FitForge initialization error:', err);
  }
}

function initSmoothScroll() {
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
      e.preventDefault();
      const targetId = this.getAttribute('href');
      if (targetId === '#') return;
      
      const target = document.querySelector(targetId);
      if (target) {
        const navHeight = document.getElementById('main-nav')?.offsetHeight || 0;
        const targetPos = target.getBoundingClientRect().top + window.pageYOffset - navHeight;
        
        window.scrollTo({
          top: targetPos,
          behavior: 'smooth'
        });
      }
    });
  });
}

/* ════════════════════════════════════════════════
   FORM STEPPER
   ════════════════════════════════════════════════ */
function initFormStepper() {
  const form = document.getElementById('fitness-form');

  document.querySelectorAll('.step-next').forEach(btn => {
    btn.addEventListener('click', () => {
      console.log('Next clicked, target step:', btn.dataset.next);
      const currentStep = btn.closest('.form-step');
      if (!currentStep) {
        console.error('Could not find parent .form-step');
        return;
      }
      if (!validateStep(currentStep)) {
        console.warn('Step validation failed');
        return;
      }
      goToStep(parseInt(btn.dataset.next));
    });
  });

  document.querySelectorAll('.step-prev').forEach(btn => {
    btn.addEventListener('click', () => goToStep(parseInt(btn.dataset.prev)));
  });

  document.querySelectorAll('.form-progress .step').forEach(stepEl => {
    stepEl.addEventListener('click', () => {
      const target = parseInt(stepEl.dataset.step);
      if (target < getCurrentStep()) goToStep(target);
    });
  });

  form.addEventListener('submit', e => {
    e.preventDefault();
    if (!validateStep(document.getElementById('step-4'))) return;
    generatePlan();
  });
}

function getCurrentStep() {
  return parseInt(document.querySelector('.form-step.active').id.replace('step-', ''));
}

function goToStep(num) {
  document.querySelectorAll('.form-step').forEach(s => s.classList.remove('active'));
  document.getElementById(`step-${num}`).classList.add('active');
  document.querySelectorAll('.form-progress .step').forEach(s => {
    const sNum = parseInt(s.dataset.step);
    s.classList.remove('active', 'done');
    if (sNum === num) s.classList.add('active');
    else if (sNum < num) s.classList.add('done');
  });
  document.getElementById('fitness-form').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function validateStep(stepEl) {
  console.log('Validating step:', stepEl.id);
  const inputs = stepEl.querySelectorAll('input[required], select[required], textarea[required]');
  let valid = true;
  inputs.forEach(inp => {
    if (inp.type === 'radio') {
      const name = inp.name;
      if (!stepEl.querySelector(`input[name="${name}"]:checked`)) {
        valid = false;
        console.warn(`Validation failed: Radio group "${name}" not selected`);
        stepEl.querySelectorAll(`.radio-card input[name="${name}"]`).forEach(r => {
          r.closest('.radio-card').querySelector('.card-body').style.borderColor = 'var(--accent-3)';
          setTimeout(() => r.closest('.radio-card').querySelector('.card-body').style.borderColor = '', 5000);
        });
      }
    } else if (!inp.value || inp.value === '') {
      valid = false;
      console.warn(`Validation failed: Input "${inp.id || inp.name}" is empty`);
      inp.style.borderColor = 'var(--accent-3)';
      setTimeout(() => inp.style.borderColor = '', 5000);
    }
  });
  return valid;
}

/* ════════════════════════════════════════════════
   SLIDER & ANIMATIONS
   ════════════════════════════════════════════════ */
function initCommitmentSlider() {
  const slider = document.getElementById('input-commitment');
  const val = document.getElementById('commitment-val');
  slider.addEventListener('input', () => { val.textContent = slider.value; });
}

function initCountUpAnimation() {
  const nums = document.querySelectorAll('.stat-num');
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const el = entry.target;
        animateCount(el, parseInt(el.dataset.count));
        observer.unobserve(el);
      }
    });
  }, { threshold: 0.5 });
  nums.forEach(n => observer.observe(n));
}

function animateCount(el, target) {
  const duration = 2000, start = performance.now();
  const tick = now => {
    const p = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - p, 3);
    el.textContent = Math.floor(eased * target).toLocaleString();
    if (p < 1) requestAnimationFrame(tick);
    else el.textContent = target.toLocaleString() + (target === 98 ? '%' : '+');
  };
  requestAnimationFrame(tick);
}

function initScrollAnimations() {
  window.addEventListener('scroll', () => {
    const nav = document.getElementById('main-nav');
    nav.style.padding = window.scrollY > 80 ? '.6rem 3rem' : '1rem 3rem';
  });
}

/* ════════════════════════════════════════════════
   GEMINI AI CONFIG
   ════════════════════════════════════════════════ */
const GEMINI_API_KEY = 'AIzaSyCsNI9DVJKMKwH5RVfZXlCbY43ZSyelFAo';
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_API_KEY}`;

/* ════════════════════════════════════════════════
   GENERATE PLAN (Async — waits for AI analysis)
   ════════════════════════════════════════════════ */
async function generatePlan() {
  const btn = document.getElementById('generate-btn');
  btn.querySelector('.btn-text').style.display = 'none';
  btn.querySelector('.btn-loader').style.display = 'inline-flex';
  btn.disabled = true;

  try {
    const data = gatherFormData();
    const plan = await buildPlan(data);
    renderResults(plan);
  } catch (err) {
    console.error('Plan generation error:', err);
    alert('Something went wrong while generating your plan. Please try again.');
  } finally {
    btn.querySelector('.btn-text').style.display = 'inline';
    btn.querySelector('.btn-loader').style.display = 'none';
    btn.disabled = false;
  }
}

function gatherFormData() {
  return {
    age: parseInt(document.getElementById('input-age').value),
    gender: document.getElementById('input-gender').value,
    height: parseInt(document.getElementById('input-height').value),
    weight: parseFloat(document.getElementById('input-weight').value),
    goal: document.querySelector('input[name="goal"]:checked').value,
    targetWeight: document.getElementById('input-target-weight').value ? parseFloat(document.getElementById('input-target-weight').value) : null,
    commitment: parseInt(document.getElementById('input-commitment').value),
    duration: parseInt(document.querySelector('input[name="duration"]:checked').value),
    lifestyle: document.getElementById('input-lifestyle').value,
    wakeTime: document.getElementById('input-waketime').value,
    workStart: document.getElementById('input-workstart').value,
    workEnd: document.getElementById('input-workend').value,
    medical: document.getElementById('input-medical').value.trim(),
    diet: document.getElementById('input-diet').value,
    budget: document.getElementById('input-budget').value,
    eatingHabits: document.getElementById('input-eating-habits').value.trim(),
    gym: document.querySelector('input[name="gym"]:checked').value,
    experience: document.getElementById('input-experience').value
  };
}

/* ════════════════════════════════════════════════
   PLAN BUILDER — Core Logic (Async for AI)
   ════════════════════════════════════════════════ */
async function buildPlan(d) {
  const bmi = (d.weight / ((d.height / 100) ** 2)).toFixed(1);
  const bmiCategory = classifyBMI(bmi);
  const clientType = classifyClient(bmi, d.goal, d.gender);
  const bmr = calculateBMR(d);
  const tdee = calculateTDEE(bmr, d.lifestyle);
  const caloricTarget = calculateCaloricTarget(tdee, d.goal, d.commitment);
  const protein = calculateProtein(d.weight, d.goal);

  // AI Fitness & Medical Analysis
  const medicalAnalysis = await analyzeFitnessProfile(d);

  // Build phases based on duration
  const phases = buildPhases(d);

  // Generate day-by-day schedule
  let dayByDay = generateDayByDay(d, phases, Math.round(caloricTarget.calories), Math.round(protein), medicalAnalysis);

  // If AI flagged exercises to avoid, filter them from day-by-day
  if (medicalAnalysis && medicalAnalysis.exercisesToAvoid && medicalAnalysis.exercisesToAvoid.length > 0) {
    dayByDay = filterDangerousExercises(dayByDay, medicalAnalysis);
  }

  return {
    bmi, bmiCategory, clientType,
    bmr: Math.round(bmr),
    tdee: Math.round(tdee),
    calories: Math.round(caloricTarget.calories),
    caloricStrategy: caloricTarget.strategy,
    protein: Math.round(protein),
    problemAnalysis: generateProblemAnalysis(clientType, d),
    dietPlan: generateDietPlan(d, Math.round(caloricTarget.calories), Math.round(protein)),
    workoutPlan: generateWorkoutPlan(d),
    dailyRoutine: generateDailyRoutine(d),
    progressStrategy: generateProgressStrategy(d, clientType),
    mistakes: generateMistakes(clientType, d),
    phases,
    dayByDay,
    medicalAnalysis,
    input: d
  };
}

/* ════════════════════════════════════════════════
   GEMINI AI — Medical Condition Analyzer
   ════════════════════════════════════════════════ */
async function analyzeFitnessProfile(d) {
  const prompt = `You are a world-class sports medicine expert, elite fitness coach, and safety advisor. Analyze the following user profile to provide a safe, effective, and optimized fitness strategy.

MEDICAL CONDITION: "${d.medical}"

USER PROFILE:
- Age: ${d.age}, Gender: ${d.gender}
- Height: ${d.height} cm, Weight: ${d.weight} kg
- BMI: ${(d.weight / ((d.height / 100) ** 2)).toFixed(1)}
- Fitness Goal: ${d.goal.replace('_', ' ')}
- Workout Experience: ${d.experience}
- Gym Access: ${d.gym === 'yes' ? 'Yes' : 'No (home workouts only)'}
- Commitment Level: ${d.commitment}/10 (Days per week they can realistically train: ${Math.floor(d.commitment * 0.7) || 3}–7 days)
- Monthly Budget: ${d.budget}
- Diet Preference: ${d.diet}
- Eating Habits: ${d.eatingHabits || 'Not reported'}

Analyze this medical condition deeply. Research what this condition means for exercise and nutrition. Then respond with ONLY a valid JSON object (no markdown, no backticks, no explanation, no trailing commas), using this exact structure:

{
  "severity": "mild" | "moderate" | "severe" | "critical",
  "conditionName": "Proper medical name of the condition (or 'None' if healthy)",
  "summary": "2-3 sentence explanation of what their profile means for fitness",
  "recommendedSplit": "ppl" | "bro_split" | "full_body" | "upper_lower",
  "splitReasoning": "Specifically why you chose this split for THIS user (e.g., 'A Bro Split is recommended because your 10/10 commitment allows for specialized high-volume days while your experience handles the isolation focus.')",
  "canWorkoutIntensely": true/false,
  "maxRecommendedIntensity": "light" | "moderate" | "high",
  "exercisesToAvoid": ["list of specific exercises that are DANGEROUS for this user's condition/experience"],
  "exerciseModifications": ["list of how to modify exercises to be safe"],
  "safeExercises": ["list of exercises that are particularly BENEFICIAL for this user"],
  "dietRecommendations": ["list of specific dietary changes needed for this user's profile and goals"],
  "foodsToAvoid": ["foods that worsen their specific health issues or block their goals"],
  "foodsToInclude": ["foods that help their specific profile"],
  "warnings": ["critical safety warnings the user MUST know"],
  "shouldConsultDoctor": true/false,
  "doctorType": "Type of specialist to consult (if any)",
  "restDaysPerWeek": number,
  "additionalNotes": "Any other strategic fitness advice for this user"
}

Split Selection Rules:
1. If Gym=No, ONLY choose "full_body" or "upper_lower".
2. If Commitment < 4, ONLY choose "full_body".
3. If Experience = Beginner, choose "full_body" unless they have high commitment (7+) and no injuries, then "upper_lower" is okay.
4. If Goal = Muscle Gain and Commitment is high (8+), "bro_split" or "ppl" is preferred.
5. If injuries are severe, prefer "full_body" to allow more recovery between sessions.
6. BRO SPLIT Definition: Dedicated days for Chest, Back, Shoulders, Legs, and Arms. Only recommend for high commitment and serious hypertrophy goals.

Be thorough, medically accurate, and err on the side of caution. If the condition is serious (heart disease, recent surgery, severe spinal issues, uncontrolled diabetes, cancer, etc.), set severity to "severe" or "critical" and canWorkoutIntensely to false. Safety is the top priority. Ensure the JSON is 100% syntactically correct.`;

  try {
    const response = await fetch(GEMINI_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.3,
          maxOutputTokens: 2048
        }
      })
    });

    if (!response.ok) {
      console.error('Gemini API error:', response.status);
      return getFallbackMedicalAnalysis(d);
    }

    const data = await response.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';

    // Robust JSON extraction
    let jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      console.error('No JSON found in Gemini response:', text);
      return getFallbackMedicalAnalysis(d.medical);
    }
    
    const jsonStr = jsonMatch[0];
    const analysis = JSON.parse(jsonStr);
    analysis._source = 'gemini';
    return analysis;

  } catch (err) {
    console.error('Medical analysis error:', err);
    return getFallbackMedicalAnalysis(d);
  }
}

function getFallbackMedicalAnalysis(d) {
  const condition = d.medical || 'None';
  return {
    _source: 'fallback',
    severity: 'moderate',
    conditionName: condition,
    summary: `You have reported "${condition}". Since we couldn't complete the AI analysis, we strongly recommend consulting a healthcare professional before starting any exercise program. The plan below is generic and may need modifications.`,
    canWorkoutIntensely: false,
    maxRecommendedIntensity: 'moderate',
    exercisesToAvoid: ['Any exercise that causes pain or discomfort in the affected area'],
    exerciseModifications: ['Start with lighter weights and progress slowly', 'Stop immediately if you feel pain', 'Focus on proper form over heavy weight'],
    safeExercises: ['Walking', 'Light stretching', 'Swimming (low impact)', 'Stationary cycling'],
    dietRecommendations: ['Maintain a balanced, anti-inflammatory diet', 'Stay well hydrated', 'Consider consulting a dietitian for condition-specific advice'],
    foodsToAvoid: ['Highly processed foods', 'Excessive sugar', 'Excessive sodium'],
    foodsToInclude: ['Fruits and vegetables', 'Lean protein', 'Whole grains', 'Omega-3 rich foods'],
    warnings: ['This is a generic recommendation. Please consult a doctor for personalized medical advice.', 'Stop any exercise immediately if you experience pain, dizziness, or shortness of breath.'],
    shouldConsultDoctor: true,
    doctorType: 'General Physician / Sports Medicine Specialist',
    restDaysPerWeek: 3,
    recommendedSplit: d.experience === 'beginner' ? 'full_body' : (d.gym === 'yes' ? 'ppl' : 'upper_lower'),
    splitReasoning: "Fallback split assigned due to AI analysis unavailability.",
    additionalNotes: 'AI analysis was unavailable. This plan uses conservative defaults. Please seek professional medical guidance.'
  };
}

/* Filter dangerous exercises from day-by-day plan based on AI analysis */
function filterDangerousExercises(dayByDay, analysis) {
  const avoidLower = (analysis.exercisesToAvoid || []).map(e => e.toLowerCase());
  const replacements = (analysis.safeExercises || []);

  return dayByDay.map(day => {
    if (day.isRest || day.exercises.length === 0) return day;

    const filtered = day.exercises.filter(ex => {
      const nameLower = ex.name.toLowerCase();
      const exClean = nameLower.replace(/[^a-z0-9 ]/g, '');
      return !avoidLower.some(avoid => {
        const avoidClean = avoid.replace(/[^a-z0-9 ]/g, '');
        if (!avoidClean) return false;
        const regex = new RegExp(`\\b${avoidClean}\\b`, 'i');
        return regex.test(exClean) || exClean.includes(avoidClean);
      });
    });

    // If exercises were removed, add a safe replacement note
    if (filtered.length < day.exercises.length) {
      const removed = day.exercises.length - filtered.length;
      if (replacements.length > 0) {
        // Add one safe exercise as replacement
        const replacement = replacements[day.dayNum % replacements.length];
        filtered.push({
          name: `✅ ${replacement} (safe alternative)`,
          setsReps: '3×12-15',
          weight: 'Light–moderate'
        });
      }
      day.medicalNote = `⚠️ ${removed} exercise(s) removed due to your medical condition. Safe alternatives added.`;
    }

    // Reduce intensity if AI says so
    if (analysis.maxRecommendedIntensity === 'light') {
      filtered.forEach(ex => {
        ex.weight = 'Light only (medical restriction)';
      });
    } else if (analysis.maxRecommendedIntensity === 'moderate') {
      filtered.forEach(ex => {
        if (ex.weight && ex.weight.includes('Heavy')) {
          ex.weight = 'Moderate max (medical restriction)';
        }
      });
    }

    return { ...day, exercises: filtered };
  });
}

function classifyBMI(bmi) {
  if (bmi < 18.5) return 'underweight';
  if (bmi < 25) return 'normal';
  if (bmi < 30) return 'overweight';
  return 'obese';
}

function classifyClient(bmi, goal) {
  const b = parseFloat(bmi);
  if (b < 18.5) return 'Skinny (Underweight)';
  if (b >= 25) return 'Overweight (Fat Loss Focus)';
  if (goal === 'fat_loss' || goal === 'recomposition') return 'Skinny Fat (Recomposition)';
  if (goal === 'muscle_gain' && b < 21) return 'Skinny (Underweight)';
  return 'Skinny Fat (Recomposition)';
}

function calculateBMR(d) {
  return d.gender === 'male'
    ? 10 * d.weight + 6.25 * d.height - 5 * d.age + 5
    : 10 * d.weight + 6.25 * d.height - 5 * d.age - 161;
}

function calculateTDEE(bmr, lifestyle) {
  return bmr * ({ sedentary: 1.2, moderate: 1.55, active: 1.725 }[lifestyle] || 1.2);
}

function calculateCaloricTarget(tdee, goal, commitment) {
  const scale = Math.max(0.5, commitment / 10);
  if (goal === 'fat_loss') {
    const deficit = Math.round(300 + 200 * scale);
    return { calories: tdee - deficit, strategy: `${deficit} kcal deficit from TDEE` };
  } else if (goal === 'muscle_gain') {
    const surplus = Math.round(200 + 150 * scale);
    return { calories: tdee + surplus, strategy: `${surplus} kcal surplus above TDEE` };
  }
  return { calories: tdee - 100, strategy: 'Near maintenance (~100 kcal deficit) with high protein' };
}

function calculateProtein(weight, goal) {
  if (goal === 'muscle_gain') return weight * 2.0;
  return weight * 1.8;
}

/* ════════════════════════════════════════════════
   PHASES SYSTEM
   ════════════════════════════════════════════════ */
function buildPhases(d) {
  const totalWeeks = d.duration / 7;
  const phases = [];

  if (d.duration === 30) {
    phases.push({
      name: 'Foundation', weeks: [1, 2],
      desc: 'Build habits, learn form, establish baseline',
      calAdjust: 0, intensityLabel: 'Moderate'
    });
    phases.push({
      name: 'Progression', weeks: [3, 4],
      desc: 'Increase intensity, dial in nutrition',
      calAdjust: d.goal === 'fat_loss' ? -50 : d.goal === 'muscle_gain' ? 50 : 0,
      intensityLabel: 'High'
    });
  } else if (d.duration === 60) {
    phases.push({
      name: 'Foundation', weeks: [1, 2, 3],
      desc: 'Build habits, learn movements, establish routine',
      calAdjust: 0, intensityLabel: 'Moderate'
    });
    phases.push({
      name: 'Progression', weeks: [4, 5, 6],
      desc: 'Increase weights & volume, tighten nutrition',
      calAdjust: d.goal === 'fat_loss' ? -75 : d.goal === 'muscle_gain' ? 75 : 0,
      intensityLabel: 'High'
    });
    phases.push({
      name: 'Intensification', weeks: [7, 8],
      desc: 'Peak intensity, push limits, fine-tune diet',
      calAdjust: d.goal === 'fat_loss' ? -100 : d.goal === 'muscle_gain' ? 100 : 0,
      intensityLabel: 'Very High'
    });
  } else {
    phases.push({
      name: 'Foundation', weeks: [1, 2, 3, 4],
      desc: 'Build habits, learn form, start progressive overload',
      calAdjust: 0, intensityLabel: 'Moderate'
    });
    phases.push({
      name: 'Progression', weeks: [5, 6, 7, 8],
      desc: 'Increase load & volume significantly, optimize nutrition',
      calAdjust: d.goal === 'fat_loss' ? -75 : d.goal === 'muscle_gain' ? 75 : 0,
      intensityLabel: 'High'
    });
    phases.push({
      name: 'Peak', weeks: [9, 10, 11],
      desc: 'Maximum intensity, advanced techniques',
      calAdjust: d.goal === 'fat_loss' ? -125 : d.goal === 'muscle_gain' ? 125 : 0,
      intensityLabel: 'Very High'
    });
    phases.push({
      name: 'Deload & Assessment', weeks: [12, 13],
      desc: 'Active recovery, assess results, plan next cycle',
      calAdjust: 0, intensityLabel: 'Light–Moderate'
    });
  }

  return phases;
}

function getPhaseForWeek(phases, weekNum) {
  return phases.find(p => p.weeks.includes(weekNum)) || phases[phases.length - 1];
}

/* ════════════════════════════════════════════════
   DAY-BY-DAY GENERATOR
   ════════════════════════════════════════════════ */
function generateDayByDay(d, phases, baseCal, baseProtein, medicalAnalysis) {
  const totalDays = d.duration;
  const hasGym = d.gym === 'yes';
  const isBeginner = d.experience === 'beginner';
  const isVeg = d.diet === 'veg';
  const days = [];

  // Get the weekly workout template
  const forcedSplit = medicalAnalysis ? medicalAnalysis.recommendedSplit : null;
  const weeklyTemplate = getWeeklyTemplate(hasGym, isBeginner, forcedSplit);

  // Build exercise library for variation
  const exerciseLibrary = buildExerciseLibrary(hasGym, isBeginner);

  for (let dayNum = 1; dayNum <= totalDays; dayNum++) {
    const weekNum = Math.ceil(dayNum / 7);
    const dayOfWeek = ((dayNum - 1) % 7); // 0=Mon, 1=Tue, ..., 6=Sun
    const phase = getPhaseForWeek(phases, weekNum);
    const weekInPhase = weekNum - phase.weeks[0] + 1;

    // Get workout type for this day of the week
    const template = weeklyTemplate[dayOfWeek];

    // Calculate progressive overload
    const progressionFactor = getProgressionFactor(weekNum, totalDays / 7, phase);

    // Calculate calories for this day
    const isRest = template.typeCss === 'rest' || template.typeCss === 'cardio';
    const isDeload = phase.name === 'Deload & Assessment';
    let dayCal = baseCal + phase.calAdjust;
    if (isRest) dayCal = Math.round(dayCal * 0.9); // 10% less on rest days
    const dayProtein = isRest ? Math.round(baseProtein * 0.9) : baseProtein;

    // Build exercises with progression
    let exercises = [];
    if (!isRest) {
      exercises = buildDayExercises(template, exerciseLibrary, weekNum, progressionFactor, isDeload);
    }

    // Build day diet
    const dayDiet = getDayDietSummary(d, isRest, template.type, Math.round(dayCal), dayProtein);

    days.push({
      dayNum,
      weekNum,
      dayOfWeek,
      dayName: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'][dayOfWeek],
      phase: phase.name,
      type: isDeload && !isRest ? template.type + ' (Deload)' : template.type,
      typeCss: template.typeCss,
      isRest,
      exercises,
      calories: Math.round(dayCal),
      protein: dayProtein,
      dietSummary: dayDiet,
      note: template.note || '',
      progressionNote: !isRest && !isDeload ? getProgressionNote(weekNum, progressionFactor) : isDeload ? 'Reduced volume — 60% of normal weight, focus on recovery' : ''
    });
  }

  return days;
}

function getWeeklyTemplate(hasGym, isBeginner, forcedSplit = null) {
  // If AI recommended a specific split, use it (if we have a template for it)
  if (forcedSplit) {
    if (forcedSplit === 'bro_split' && hasGym) return getBroSplitTemplate();
    if (forcedSplit === 'ppl' && hasGym) return getPPLTemplate();
    if (forcedSplit === 'upper_lower') return hasGym ? getUpperLowerGymTemplate() : getUpperLowerHomeTemplate();
    if (forcedSplit === 'full_body') return hasGym ? getFullBodyGymTemplate() : getFullBodyHomeTemplate();
  }

  // Fallback / Default logic
  if (hasGym && isBeginner) return getFullBodyGymTemplate();
  if (hasGym && !isBeginner) return getPPLTemplate();
  if (!hasGym && isBeginner) return getFullBodyHomeTemplate();
  return getUpperLowerHomeTemplate();
}

function getPPLTemplate() {
  return [
    { type: 'Push', typeCss: 'push', muscleGroups: ['chest', 'shoulders', 'triceps'] },
    { type: 'Pull', typeCss: 'pull', muscleGroups: ['back', 'biceps', 'rear_delts'] },
    { type: 'Legs', typeCss: 'legs', muscleGroups: ['quads', 'hamstrings', 'glutes', 'calves'] },
    { type: 'Push', typeCss: 'push', muscleGroups: ['chest', 'shoulders', 'triceps'] },
    { type: 'Pull', typeCss: 'pull', muscleGroups: ['back', 'biceps', 'rear_delts'] },
    { type: 'Legs', typeCss: 'legs', muscleGroups: ['quads', 'hamstrings', 'glutes', 'calves'] },
    { type: 'Rest', typeCss: 'rest' }
  ];
}

function getBroSplitTemplate() {
  return [
    { type: 'Chest Day', typeCss: 'push', muscleGroups: ['chest'] },
    { type: 'Back Day', typeCss: 'pull', muscleGroups: ['back'] },
    { type: 'Shoulder Day', typeCss: 'push', muscleGroups: ['shoulders', 'rear_delts'] },
    { type: 'Leg Day', typeCss: 'legs', muscleGroups: ['quads', 'hamstrings', 'glutes', 'calves'] },
    { type: 'Arm Day', typeCss: 'pull', muscleGroups: ['biceps', 'triceps'] },
    { type: 'Active Recovery', typeCss: 'cardio', note: 'Light cardio + Abs' },
    { type: 'Rest', typeCss: 'rest' }
  ];
}

function getUpperLowerGymTemplate() {
  return [
    { type: 'Upper Body A', typeCss: 'upper', muscleGroups: ['chest', 'back', 'shoulders'] },
    { type: 'Lower Body A', typeCss: 'lower', muscleGroups: ['quads', 'hamstrings', 'calves'] },
    { type: 'Rest + Walk', typeCss: 'cardio' },
    { type: 'Upper Body B', typeCss: 'upper', muscleGroups: ['chest', 'back', 'triceps', 'biceps'] },
    { type: 'Lower Body B', typeCss: 'lower', muscleGroups: ['quads', 'hamstrings', 'glutes'] },
    { type: 'Active Recovery', typeCss: 'cardio' },
    { type: 'Rest', typeCss: 'rest' }
  ];
}

function getFullBodyGymTemplate() {
  return [
    { type: 'Full Body A', typeCss: 'full', muscleGroups: ['compound_push', 'compound_pull', 'legs', 'core'] },
    { type: 'Rest + Cardio', typeCss: 'cardio', note: 'Light cardio — 20 min brisk walk or cycling' },
    { type: 'Full Body B', typeCss: 'full', muscleGroups: ['compound_push', 'compound_pull', 'legs', 'core'] },
    { type: 'Rest + Cardio', typeCss: 'cardio', note: 'Light cardio — 20 min brisk walk or cycling' },
    { type: 'Full Body C', typeCss: 'full', muscleGroups: ['compound_push', 'compound_pull', 'legs', 'core'] },
    { type: 'Active Recovery', typeCss: 'rest', note: 'Stretching, yoga, or a long walk. No heavy training.' },
    { type: 'Rest', typeCss: 'rest' }
  ];
}

function getFullBodyHomeTemplate() {
  return [
    { type: 'Full Body', typeCss: 'full', muscleGroups: ['bodyweight_push', 'bodyweight_pull', 'bodyweight_legs', 'core'] },
    { type: 'Rest + Walk', typeCss: 'cardio', note: '30 min brisk walk + light stretching' },
    { type: 'Full Body', typeCss: 'full', muscleGroups: ['bodyweight_push', 'bodyweight_pull', 'bodyweight_legs', 'core'] },
    { type: 'Rest + Walk', typeCss: 'cardio', note: '30 min brisk walk + light stretching' },
    { type: 'Full Body', typeCss: 'full', muscleGroups: ['bodyweight_push', 'bodyweight_pull', 'bodyweight_legs', 'core'] },
    { type: 'Active Recovery', typeCss: 'rest', note: 'Yoga, stretching, mobility work' },
    { type: 'Rest', typeCss: 'rest' }
  ];
}

function getUpperLowerHomeTemplate() {
  return [
    { type: 'Upper Body', typeCss: 'upper', muscleGroups: ['bodyweight_push', 'bodyweight_pull', 'core'] },
    { type: 'Lower Body', typeCss: 'lower', muscleGroups: ['bodyweight_legs', 'core'] },
    { type: 'Rest + Walk', typeCss: 'cardio', note: '30 min brisk walk' },
    { type: 'Upper Body', typeCss: 'upper', muscleGroups: ['bodyweight_push', 'bodyweight_pull', 'core'] },
    { type: 'Lower Body', typeCss: 'lower', muscleGroups: ['bodyweight_legs', 'core'] },
    { type: 'Active Recovery', typeCss: 'rest', note: 'Yoga, stretching, mobility work' },
    { type: 'Rest', typeCss: 'rest' }
  ];
}

function buildExerciseLibrary(hasGym, isBeginner) {
  if (hasGym) {
    return {
      // — GYM EXERCISES — (multiple variants per slot for rotation)
      chest: [
        [
          { name: 'Flat Barbell Bench Press', base: '3×10', heavy: '4×6-8' },
          { name: 'Incline Dumbbell Press', base: '3×10-12', heavy: '3×8-10' },
          { name: 'Cable Flyes', base: '3×12-15', heavy: '3×10-12' },
        ],
        [
          { name: 'Flat Dumbbell Press', base: '3×10', heavy: '4×8' },
          { name: 'Incline Barbell Press', base: '3×10-12', heavy: '3×8-10' },
          { name: 'Pec Deck Machine', base: '3×12-15', heavy: '3×10-12' },
        ],
      ],
      shoulders: [
        [
          { name: 'Dumbbell Shoulder Press', base: '3×10-12', heavy: '4×8' },
          { name: 'Cable Lateral Raises', base: '3×15', heavy: '4×12-15' },
        ],
        [
          { name: 'Overhead Press (Barbell)', base: '3×10', heavy: '4×6-8' },
          { name: 'Dumbbell Lateral Raises', base: '3×15', heavy: '4×12-15' },
        ],
      ],
      triceps: [
        [
          { name: 'Rope Pushdowns', base: '3×12-15', heavy: '3×10-12' },
          { name: 'Overhead Tricep Extension', base: '3×10-12', heavy: '3×8-10' },
        ],
        [
          { name: 'Close-Grip Bench Press', base: '3×10', heavy: '3×8' },
          { name: 'Tricep Dips', base: '3×10-12', heavy: '3×8-10' },
        ],
      ],
      back: [
        [
          { name: 'Barbell Bent Over Row', base: '3×10', heavy: '4×6-8' },
          { name: 'Lat Pulldown (Wide)', base: '3×10-12', heavy: '3×8-10' },
          { name: 'Seated Cable Row', base: '3×10-12', heavy: '3×8-10' },
        ],
        [
          { name: 'Deadlift', base: '3×5-6', heavy: '4×3-5' },
          { name: 'Pull-ups / Assisted Pull-ups', base: '3×8-10', heavy: '4×6-8' },
          { name: 'Dumbbell Row (Single Arm)', base: '3×10-12', heavy: '3×8-10' },
        ],
      ],
      biceps: [
        [
          { name: 'Barbell Curl', base: '3×10-12', heavy: '3×8-10' },
          { name: 'Hammer Curls', base: '3×10-12', heavy: '3×8-10' },
        ],
        [
          { name: 'Incline Dumbbell Curl', base: '3×10-12', heavy: '3×8-10' },
          { name: 'Cable Curl', base: '3×12-15', heavy: '3×10-12' },
        ],
      ],
      rear_delts: [
        [{ name: 'Face Pulls', base: '3×15-20', heavy: '4×12-15' }],
        [{ name: 'Reverse Pec Deck', base: '3×15', heavy: '3×12' }],
      ],
      quads: [
        [
          { name: 'Barbell Back Squat', base: '3×10', heavy: '4×6-8' },
          { name: 'Leg Press', base: '3×12', heavy: '3×10' },
          { name: 'Leg Extension', base: '3×12-15', heavy: '3×10-12' },
        ],
        [
          { name: 'Front Squat', base: '3×8-10', heavy: '4×6-8' },
          { name: 'Hack Squat', base: '3×10-12', heavy: '3×8-10' },
          { name: 'Walking Lunges', base: '3×12 each', heavy: '3×10 each' },
        ],
      ],
      hamstrings: [
        [
          { name: 'Romanian Deadlift', base: '3×10', heavy: '4×8' },
          { name: 'Leg Curl Machine', base: '3×12-15', heavy: '3×10-12' },
        ],
        [
          { name: 'Stiff-Leg Deadlift', base: '3×10', heavy: '4×8' },
          { name: 'Nordic Hamstring Curl', base: '3×6-8', heavy: '3×8-10' },
        ],
      ],
      glutes: [
        [{ name: 'Hip Thrust', base: '3×12', heavy: '4×8-10' }],
        [{ name: 'Cable Pull-through', base: '3×12-15', heavy: '3×10-12' }],
      ],
      calves: [
        [{ name: 'Standing Calf Raises', base: '4×15-20', heavy: '4×12-15' }],
        [{ name: 'Seated Calf Raises', base: '4×15-20', heavy: '4×12-15' }],
      ],
      // Beginner compound groups
      compound_push: [
        [
          { name: 'Barbell Bench Press', base: '3×10-12', heavy: '3×8-10' },
          { name: 'Dumbbell Shoulder Press', base: '3×10-12', heavy: '3×8-10' },
        ],
        [
          { name: 'Incline Dumbbell Press', base: '3×10-12', heavy: '3×8-10' },
          { name: 'Overhead Press', base: '3×10-12', heavy: '3×8-10' },
        ],
      ],
      compound_pull: [
        [
          { name: 'Bent Over Row', base: '3×10-12', heavy: '3×8-10' },
          { name: 'Lat Pulldown', base: '3×10-12', heavy: '3×8-10' },
        ],
        [
          { name: 'Seated Cable Row', base: '3×10-12', heavy: '3×8-10' },
          { name: 'Assisted Pull-ups', base: '3×8-10', heavy: '3×6-8' },
        ],
      ],
      legs: [
        [
          { name: 'Goblet Squat', base: '3×12', heavy: '3×10' },
          { name: 'Leg Press', base: '3×12', heavy: '3×10' },
          { name: 'Leg Curl', base: '3×12-15', heavy: '3×10-12' },
        ],
        [
          { name: 'Barbell Squat', base: '3×10', heavy: '3×8' },
          { name: 'Romanian Deadlift', base: '3×10', heavy: '3×8' },
          { name: 'Walking Lunges', base: '3×10 each', heavy: '3×8 each' },
        ],
      ],
      core: [
        [{ name: 'Plank Hold', base: '3×30-45s', heavy: '3×45-60s' }],
        [{ name: 'Cable Crunches', base: '3×15', heavy: '3×12' }],
        [{ name: 'Hanging Leg Raises', base: '3×10-12', heavy: '3×12-15' }],
      ],
    };
  } else {
    // BODYWEIGHT
    return {
      bodyweight_push: [
        [
          { name: 'Push-ups', base: '3×10-15', heavy: '4×12-20' },
          { name: 'Diamond Push-ups', base: '3×8-12', heavy: '3×12-15' },
        ],
        [
          { name: 'Wide Push-ups', base: '3×12-15', heavy: '4×15-20' },
          { name: 'Pike Push-ups', base: '3×8-12', heavy: '3×10-15' },
        ],
        [
          { name: 'Decline Push-ups (feet elevated)', base: '3×10-12', heavy: '3×12-15' },
          { name: 'Archer Push-ups', base: '3×6-8 each', heavy: '3×8-10 each' },
        ],
      ],
      bodyweight_pull: [
        [
          { name: 'Inverted Rows (table)', base: '3×8-12', heavy: '3×12-15' },
          { name: 'Doorframe Rows / Towel Rows', base: '3×10-12', heavy: '3×12-15' },
        ],
        [
          { name: 'Backpack Rows', base: '3×10-12', heavy: '3×12-15' },
          { name: 'Superman Pulls', base: '3×12-15', heavy: '3×15-20' },
        ],
      ],
      bodyweight_legs: [
        [
          { name: 'Bodyweight Squats', base: '3×15-20', heavy: '4×20-25' },
          { name: 'Lunges (alternating)', base: '3×10 each', heavy: '3×12 each' },
          { name: 'Glute Bridges', base: '3×15-20', heavy: '3×20-25' },
        ],
        [
          { name: 'Bulgarian Split Squats', base: '3×8-10 each', heavy: '3×10-12 each' },
          { name: 'Sumo Squats', base: '3×15-20', heavy: '4×20-25' },
          { name: 'Single-Leg Glute Bridge', base: '3×10 each', heavy: '3×12 each' },
        ],
        [
          { name: 'Jump Squats', base: '3×10-12', heavy: '3×12-15' },
          { name: 'Step-ups (on chair)', base: '3×10 each', heavy: '3×12 each' },
          { name: 'Wall Sit', base: '3×30-45s', heavy: '3×45-60s' },
        ],
      ],
      core: [
        [
          { name: 'Plank Hold', base: '3×30-45s', heavy: '3×45-60s' },
          { name: 'Bicycle Crunches', base: '3×20', heavy: '3×25-30' },
        ],
        [
          { name: 'Mountain Climbers', base: '3×20', heavy: '3×30' },
          { name: 'Lying Leg Raises', base: '3×12-15', heavy: '3×15-20' },
        ],
        [
          { name: 'Dead Bug', base: '3×10 each', heavy: '3×12 each' },
          { name: 'Superman Hold', base: '3×15-20', heavy: '3×20-25' },
        ],
      ],
    };
  }
}

function getProgressionFactor(weekNum, totalWeeks, phase) {
  // 0 to 1 progression within the plan
  return Math.min(weekNum / totalWeeks, 1);
}

function buildDayExercises(template, library, weekNum, progression, isDeload) {
  if (template.typeCss === 'rest' || template.typeCss === 'cardio') return [];

  const exercises = [];
  const groups = template.muscleGroups || [];

  groups.forEach(group => {
    const variations = library[group];
    if (!variations) return;

    // Rotate variations every 1-2 weeks
    const varIndex = Math.floor((weekNum - 1) / 2) % variations.length;
    const chosen = variations[varIndex];

    chosen.forEach(ex => {
      const useHeavy = progression > 0.4 && !isDeload;
      const reps = isDeload ? ex.base : (useHeavy ? ex.heavy : ex.base);

      // Apply progressive overload notes
      let weight = '';
      if (isDeload) {
        weight = '60% of normal';
      } else if (progression < 0.3) {
        weight = 'Light–moderate (learn form)';
      } else if (progression < 0.6) {
        weight = 'Moderate (RPE 7-8)';
      } else {
        weight = 'Heavy (RPE 8-9)';
      }

      exercises.push({
        name: ex.name,
        setsReps: reps,
        weight
      });
    });
  });

  return exercises;
}

function getProgressionNote(weekNum, progression) {
  if (weekNum <= 2) return '🟢 Focus on form & mind-muscle connection. Light to moderate weight.';
  if (weekNum <= 4) return '🟡 Start pushing weight up gradually. Add 2.5kg where possible.';
  if (weekNum <= 6) return '🟠 Working sets should feel challenging. RPE 7-8 target.';
  if (weekNum <= 8) return '🔴 Push towards rep PRs. If you hit the top of the rep range, increase weight next session.';
  if (weekNum <= 10) return '🔴 Peak performance weeks. Go heavy with good form. RPE 8-9.';
  return '🟢 Deload / cruise week. Reduce intensity, focus on recovery & technique.';
}

/* ════════════════════════════════════════════════
   DAY DIET SUMMARY
   ════════════════════════════════════════════════ */
function getDayDietSummary(d, isRest, workoutType, calories, protein) {
  const isVeg = d.diet === 'veg';
  const isEgg = d.diet === 'eggetarian';

  // Rotate between different meal themes
  const mealThemes = isVeg ? [
    'Moong chilla + curd | Dal rice + sabzi | Paneer roti + salad',
    'Poha + sprouts | Rajma rice + raita | Roti + palak paneer',
    'Oats upma + nuts | Chole rice + salad | Tofu sabzi + roti',
    'Besan chilla + chutney | Dal fry + rice + curd | Paneer tikka + roti',
    'Idli + sambar | Mixed dal rice + salad | Roti + mushroom sabzi',
  ] : [
    'Egg omelette (3) + toast | Chicken rice + dal + salad | Fish curry + roti',
    'Egg bhurji + roti | Grilled chicken + rice + raita | Chicken soup + bread',
    'Oats + whey + banana | Egg curry + rice + sabzi | Grilled fish + salad',
    'Boiled eggs (4) + toast | Chicken biryani (measured) + raita | Omelette + chapati',
    'Protein smoothie + eggs | Fish fry + rice + dal + salad | Chicken tikka + roti',
  ];

  const eggThemes = [
    'Egg omelette (3) + toast | Dal rice + sabzi + curd | Egg bhurji + roti',
    'Boiled eggs (3) + paratha | Rajma rice + egg curry | Paneer roti + salad',
    'Egg dosa + chutney | Chole rice + boiled eggs | Omelette + roti + dal',
    'French toast (eggs) + fruit | Egg biryani + raita | Paneer sabzi + roti',
    'Oats + eggs scrambled | Dal fry + egg curry + rice | Egg roll + salad',
  ];

  const themes = isVeg ? mealThemes : (isEgg ? eggThemes : mealThemes);

  let restNote = '';
  if (isRest) {
    restNote = ' Slightly lower carbs on rest day.';
  } else if (workoutType && workoutType.toLowerCase().includes('leg')) {
    restNote = ' Extra carbs today for leg day energy.';
  }

  // Rotate themes by... well, using a simple hash
  const idx = (calories + protein) % themes.length;
  const theme = themes[idx];

  return {
    meals: theme,
    calories,
    protein,
    note: restNote
  };
}

/* ════════════════════════════════════════════════
   PROBLEM ANALYSIS
   ════════════════════════════════════════════════ */
function generateProblemAnalysis(clientType) {
  const analyses = {
    'Skinny (Underweight)': `You're currently underweight with a BMI indicating your body needs more fuel. Your main challenge is eating enough calories consistently to support muscle growth. Most skinny individuals overestimate how much they eat — you likely need to increase your daily intake significantly while focusing on resistance training to build lean mass, not just fat.`,
    'Overweight (Fat Loss Focus)': `You're carrying excess body fat that needs to come down for both health and aesthetics. Your main challenge is creating a sustainable caloric deficit without starving yourself or losing muscle. The key is protein-rich meals, consistent training, and patience — crash diets will only backfire. We'll focus on gradual, sustainable fat loss.`,
    'Skinny Fat (Recomposition)': `You have a "skinny fat" profile — normal weight but lacking muscle definition, with some stubborn fat. Your main challenge is building muscle while slowly losing fat at the same time. This requires eating near maintenance calories with very high protein, and following a structured strength training program with progressive overload.`
  };
  return analyses[clientType] || analyses['Skinny Fat (Recomposition)'];
}

/* ════════════════════════════════════════════════
   DIET PLAN GENERATOR
   ════════════════════════════════════════════════ */
function generateDietPlan(d, calories, protein) {
  // Protein is already calculated (P * 4 kcal)
  // Fat: aiming for ~25% of total calories
  const fats = Math.round((calories * 0.25) / 9);
  // Carbs: The remainder of calories
  const carbs = Math.round((calories - (protein * 4) - (fats * 9)) / 4);
  const isVeg = d.diet === 'veg';

  const meals = d.goal === 'fat_loss'
    ? getFatLossMeals(isVeg) : d.goal === 'muscle_gain'
    ? getMuscleGainMeals(isVeg) : getRecompMeals(isVeg);

  return {
    calories, protein, carbs, fats,
    strategy: d.goal === 'fat_loss' ? 'Caloric Deficit' : d.goal === 'muscle_gain' ? 'Caloric Surplus' : 'Maintenance (High Protein)',
    meals,
    supplements: getSupplements(d.budget),
    hydration: '3–4 liters of water daily. Add lemon or electrolytes if needed.',
    tips: getDietTips(d)
  };
}

function getFatLossMeals(isVeg) {
  if (isVeg) {
    return [
      { time: '7:30 AM', name: 'Breakfast', items: 'Moong dal chilla (2) + mint chutney + green tea', calories: '~280', protein: '15g' },
      { time: '10:30 AM', name: 'Mid-Morning', items: '1 cup curd (low fat) + 10 almonds', calories: '~180', protein: '10g' },
      { time: '1:00 PM', name: 'Lunch', items: '1 roti + rajma/chole + salad + curd', calories: '~420', protein: '22g' },
      { time: '4:30 PM', name: 'Pre-Workout', items: '1 banana + whey (or buttermilk + roasted chana)', calories: '~200', protein: '18g' },
      { time: '8:00 PM', name: 'Dinner', items: '1 bowl dal + sabzi + 1 roti + salad', calories: '~350', protein: '16g' }
    ];
  }
  return [
    { time: '7:30 AM', name: 'Breakfast', items: '3 egg whites + 1 whole egg omelette + toast + green tea', calories: '~300', protein: '22g' },
    { time: '10:30 AM', name: 'Mid-Morning', items: 'Greek yogurt/curd + 10 almonds', calories: '~180', protein: '12g' },
    { time: '1:00 PM', name: 'Lunch', items: '150g chicken/fish + 1 cup rice + dal + salad', calories: '~450', protein: '35g' },
    { time: '4:30 PM', name: 'Pre-Workout', items: '1 banana + whey or 2 boiled eggs', calories: '~200', protein: '20g' },
    { time: '8:00 PM', name: 'Dinner', items: '1 roti + grilled chicken/paneer + sabzi + salad', calories: '~380', protein: '30g' }
  ];
}

function getMuscleGainMeals(isVeg) {
  if (isVeg) {
    return [
      { time: '7:00 AM', name: 'Breakfast', items: '2 parathas (ghee) + milk + banana + 15 almonds', calories: '~550', protein: '18g' },
      { time: '10:00 AM', name: 'Mid-Morning', items: 'Paneer bhurji (100g) + 2 bread slices', calories: '~400', protein: '22g' },
      { time: '1:00 PM', name: 'Lunch', items: '2 roti + 1.5 cups rice + dal fry + sabzi + curd', calories: '~650', protein: '24g' },
      { time: '4:30 PM', name: 'Pre-Workout', items: '2 bananas + dry fruits + peanut butter toast', calories: '~350', protein: '12g' },
      { time: '7:30 PM', name: 'Post-Workout', items: 'Whey + banana (or 2 glasses milk + honey)', calories: '~250', protein: '25g' },
      { time: '9:00 PM', name: 'Dinner', items: '2 roti + rajma/chole + paneer sabzi + milk', calories: '~550', protein: '28g' }
    ];
  }
  return [
    { time: '7:00 AM', name: 'Breakfast', items: '4 eggs omelette + 2 toast + milk + banana', calories: '~600', protein: '35g' },
    { time: '10:00 AM', name: 'Mid-Morning', items: 'Chicken sandwich or PB banana shake', calories: '~350', protein: '22g' },
    { time: '1:00 PM', name: 'Lunch', items: '200g chicken/fish + 2 cups rice + dal + curd', calories: '~700', protein: '45g' },
    { time: '4:30 PM', name: 'Pre-Workout', items: '2 bananas + dry fruits + PB toast', calories: '~320', protein: '12g' },
    { time: '7:30 PM', name: 'Post-Workout', items: 'Whey + banana + oats shake', calories: '~300', protein: '30g' },
    { time: '9:00 PM', name: 'Dinner', items: '2 roti + grilled chicken (150g) + sabzi + milk', calories: '~550', protein: '40g' }
  ];
}

function getRecompMeals(isVeg) {
  if (isVeg) {
    return [
      { time: '7:30 AM', name: 'Breakfast', items: 'Oats + milk + whey + banana + 10 almonds', calories: '~400', protein: '28g' },
      { time: '10:30 AM', name: 'Mid-Morning', items: 'Paneer tikka (80g) or roasted chana (50g)', calories: '~220', protein: '16g' },
      { time: '1:00 PM', name: 'Lunch', items: '1.5 roti + rice + dal + sabzi + curd + salad', calories: '~500', protein: '20g' },
      { time: '4:30 PM', name: 'Pre-Workout', items: 'Banana + black coffee or buttermilk + makhana', calories: '~180', protein: '6g' },
      { time: '8:00 PM', name: 'Dinner', items: '1 roti + tofu/paneer sabzi + dal + salad', calories: '~420', protein: '24g' }
    ];
  }
  return [
    { time: '7:30 AM', name: 'Breakfast', items: '3 eggs (1 whole + 2 whites) + oats + banana', calories: '~380', protein: '28g' },
    { time: '10:30 AM', name: 'Mid-Morning', items: 'Curd + almonds or boiled chicken (100g)', calories: '~200', protein: '18g' },
    { time: '1:00 PM', name: 'Lunch', items: '150g chicken + 1 cup rice + dal + salad', calories: '~520', protein: '38g' },
    { time: '4:30 PM', name: 'Pre-Workout', items: 'Banana + black coffee or 2 boiled eggs', calories: '~180', protein: '14g' },
    { time: '8:00 PM', name: 'Dinner', items: '1 roti + grilled fish/chicken (120g) + sabzi', calories: '~400', protein: '32g' }
  ];
}

function getSupplements(budget) {
  if (budget === 'low') return 'Focus on whole foods. If possible, basic whey protein (₹1,200–1,500/kg) + creatine monohydrate (₹500/month).';
  if (budget === 'medium') return 'Whey protein (1 scoop post-workout), Creatine monohydrate (5g daily), basic multivitamin.';
  return 'Whey Isolate, Creatine (5g daily), Omega-3 fish oil, Vitamin D3, Magnesium, multivitamin.';
}

function getDietTips(d) {
  const tips = [];
  if (d.goal === 'fat_loss') {
    tips.push('Drink water 20 min before meals to control portions.');
    tips.push('Avoid liquid calories — no sodas, juices, sweetened chai.');
    tips.push('Load up on vegetables at lunch and dinner.');
  } else if (d.goal === 'muscle_gain') {
    tips.push('Drink your calories if you struggle to eat enough — milk + banana + PB shakes.');
    tips.push('Never skip breakfast. Add an extra roti or glass of milk to each meal.');
    tips.push('Small additions add up — an extra egg, extra spoon of rice.');
  } else {
    tips.push('Protein is the centerpiece of every meal. Non-negotiable.');
    tips.push('Don\'t obsess over the scale — trust photos and strength gains.');
    tips.push('Take progress photos every 2 weeks.');
  }
  tips.push('Meal prep on weekends to stay consistent during busy days.');
  return tips;
}

/* ════════════════════════════════════════════════
   WORKOUT PLAN GENERATOR (Overview)
   ════════════════════════════════════════════════ */
function generateWorkoutPlan(d) {
  const hasGym = d.gym === 'yes';
  const isBeginner = d.experience === 'beginner';
  if (hasGym) return isBeginner ? getBeginnerGymOverview(d) : getIntermediateGymOverview(d);
  return isBeginner ? getBeginnerHomeOverview(d) : getIntermediateHomeOverview(d);
}

function getBeginnerGymOverview(d) {
  return {
    split: 'Full Body (3 days/week)',
    schedule: 'Mon – Wed – Fri',
    note: 'Full body 3x/week gives beginners the fastest results. Focus on proper form first.',
    cardio: generateCardio(d),
    progressionTip: 'Add 2.5kg every 1–2 weeks on compound lifts.'
  };
}
function getIntermediateGymOverview(d) {
  return {
    split: 'Push / Pull / Legs (6 days/week)',
    schedule: 'Mon: Push, Tue: Pull, Wed: Legs, Thu: Push, Fri: Pull, Sat: Legs, Sun: Rest',
    note: 'PPL is the gold standard. Each muscle trained 2x/week for maximum growth.',
    cardio: generateCardio(d),
    progressionTip: 'Track every workout. Add reps or weight each week.'
  };
}
function getBeginnerHomeOverview(d) {
  return {
    split: 'Full Body Bodyweight (3 days/week)',
    schedule: 'Mon – Wed – Fri',
    note: 'Bodyweight training is incredibly effective for beginners. Master form first.',
    cardio: generateCardio(d),
    progressionTip: 'Add reps, slow down tempo, or progress to harder variations.'
  };
}
function getIntermediateHomeOverview(d) {
  return {
    split: 'Upper / Lower Split (4 days/week)',
    schedule: 'Mon: Upper, Tue: Lower, Thu: Upper, Fri: Lower',
    note: 'Upper/Lower allows higher volume at home. Use backpack with books for resistance.',
    cardio: generateCardio(d),
    progressionTip: 'Use a heavy backpack for resistance. Progress to harder exercise variations.'
  };
}

function generateCardio(d) {
  if (d.goal === 'fat_loss') return { type: '20–30 min moderate', frequency: '3–4x/week', options: 'Brisk walking, cycling, jump rope. Walk 8,000–10,000 steps daily.' };
  if (d.goal === 'muscle_gain') return { type: '10–15 min light', frequency: '2x/week max', options: 'Light walking/cycling. Keep minimal. 6,000–8,000 daily steps.' };
  return { type: '15–20 min moderate', frequency: '2–3x/week', options: 'Brisk walking, light jogging, cycling.' };
}

/* ════════════════════════════════════════════════
   DAILY ROUTINE
   ════════════════════════════════════════════════ */
function generateDailyRoutine(d) {
  const wakeH = parseInt(d.wakeTime.split(':')[0]);
  const wakeM = parseInt(d.wakeTime.split(':')[1]);
  const startH = parseInt(d.workStart.split(':')[0]);
  const endH = parseInt(d.workEnd.split(':')[0]);
  const hasTimeBefore = (startH - wakeH) >= 2;

  const fmt = (h, m) => {
    const ampm = h >= 12 ? 'PM' : 'AM';
    const dh = h > 12 ? h - 12 : h === 0 ? 12 : h;
    return `${dh}:${String(m).padStart(2, '0')} ${ampm}`;
  };

  const routine = [];
  routine.push({ time: fmt(wakeH, wakeM), activity: '🌅 Wake up', detail: 'Drink 500ml water immediately.' });

  if (hasTimeBefore) {
    routine.push({ time: fmt(wakeH + 1, 0), activity: '🏋️ Workout', detail: '45–60 min training. Max focus.' });
    routine.push({ time: fmt(wakeH + 2, 0), activity: '🍳 Breakfast + Shower', detail: 'Protein-rich breakfast within 60 min of workout.' });
  } else {
    routine.push({ time: fmt(wakeH, wakeM + 20 > 59 ? 0 : wakeM + 20), activity: '🍳 Breakfast', detail: 'High protein to start the day.' });
  }
  routine.push({ time: fmt(startH, 0), activity: '💼 Work / College', detail: 'Stay active — stairs, walk breaks.' });
  routine.push({ time: fmt(Math.min(startH + 3, endH), 0), activity: '🥗 Mid-Morning Snack', detail: 'Protein-rich mini meal.' });
  routine.push({ time: fmt(Math.min(startH + 5, endH), 0), activity: '🍛 Lunch', detail: 'Biggest meal. Protein + carbs + veggies.' });
  if (!hasTimeBefore) {
    routine.push({ time: fmt(endH + 1, 0), activity: '🏋️ Workout', detail: '45–60 min. Pre-workout snack 30 min before.' });
    routine.push({ time: fmt(endH + 2, 0), activity: '🥤 Post-Workout', detail: 'Protein shake or meal within 60 min.' });
  }
  const dinnerH = hasTimeBefore ? endH + 1 : endH + 3;
  routine.push({ time: fmt(Math.min(dinnerH, 21), 0), activity: '🍽️ Dinner', detail: 'Light but protein-rich. 2 hours before sleep.' });
  routine.push({ time: fmt(Math.min(dinnerH + 2, 23), 0), activity: '📵 Screen Off', detail: 'Read, stretch, or meditate.' });
  routine.push({ time: fmt(Math.min(dinnerH + 2, 23), 30), activity: '😴 Sleep', detail: '7–8 hours. Non-negotiable.' });

  return {
    workoutTiming: hasTimeBefore ? 'Morning (before work)' : 'Evening (after work)',
    routine,
    sleepTarget: '7–8 hours minimum.'
  };
}

/* ════════════════════════════════════════════════
   PROGRESS STRATEGY
   ════════════════════════════════════════════════ */
function generateProgressStrategy(d, clientType) {
  const s = [
    { title: 'Weekly Weigh-in', detail: 'Same time every morning, track weekly average — NOT daily fluctuations.' },
    { title: 'Progress Photos', detail: 'Front/side/back every 2 weeks, same lighting. More reliable than the scale.' },
    { title: 'Strength Tracking', detail: 'Log every workout. If strength goes up consistently, your program is working.' },
    { title: 'Measurements', detail: 'Chest, waist, hips, arms every 2 weeks with tape measure.' }
  ];

  const adj = d.goal === 'fat_loss'
    ? 'If no weight loss in 2 weeks, reduce by 100–150 kcal OR add one cardio session. Never drop below BMR.'
    : d.goal === 'muscle_gain'
    ? 'If no weight gain in 2 weeks, add 150–200 kcal. If gaining >0.5 kg/week, reduce by 100 kcal.'
    : 'If strength stalls for 3 weeks, increase by 100 kcal. If waist grows without strength gains, cut carbs at dinner.';

  s.push({ title: 'When to Adjust', detail: adj });
  return s;
}

/* ════════════════════════════════════════════════
   COMMON MISTAKES
   ════════════════════════════════════════════════ */
function generateMistakes(clientType, d) {
  const m = [
    { mistake: 'Skipping meals to "save calories"', why: 'Leads to overeating later and muscle loss.' },
    { mistake: 'Not sleeping enough', why: 'Less than 6 hours sabotages results. Growth hormone needs deep sleep.' },
    { mistake: 'Changing programs every 2 weeks', why: 'Stick with your program for 8–12 weeks minimum.' }
  ];

  if (d.goal === 'fat_loss' || clientType.includes('Overweight')) {
    m.push({ mistake: 'Only cardio, no weight training', why: 'You\'ll lose muscle and end up skinny fat.' });
    m.push({ mistake: 'Extreme calorie restriction (<1200 kcal)', why: 'Crashes metabolism. Moderate deficit works better.' });
    m.push({ mistake: 'Eliminating carbs completely', why: 'Carbs fuel workouts. Reduce them, don\'t eliminate.' });
  }
  if (d.goal === 'muscle_gain' || clientType.includes('Skinny')) {
    m.push({ mistake: 'Not eating enough', why: 'Track calories for 3 days — you likely eat less than you think.' });
    m.push({ mistake: 'Ego lifting with bad form', why: 'Builds injuries, not muscle. Drop the ego.' });
    m.push({ mistake: 'Skipping legs', why: 'Squats/deadlifts release the most growth hormone.' });
  }
  if (clientType.includes('Skinny Fat')) {
    m.push({ mistake: 'Going on a severe cut first', why: 'You need muscle, not more weight loss. Eat at maintenance.' });
    m.push({ mistake: 'Obsessing over scale weight', why: 'Weight may stay same while body changes. Trust photos.' });
  }
  if (d.commitment <= 5) {
    m.push({ mistake: 'Waiting for motivation', why: 'Build habits & discipline. Show up on bad days.' });
  }
  return m;
}

/* ════════════════════════════════════════════════
   RENDER RESULTS
   ════════════════════════════════════════════════ */
function renderResults(plan) {
  const container = document.getElementById('results-container');
  container.innerHTML = '';
  // Add staggered entry class
  container.classList.add('stagger-in');

  // New: Render Roadmap & Focus
  container.innerHTML += renderRoadmap(plan);
  container.innerHTML += renderDailyFocus(plan);

  // 1. Client Profile
  container.innerHTML += buildResultCard('👤', 'Client Profile & Analysis', `
    <div style="display:grid; grid-template-columns: 1fr 1fr; gap: 1rem;">
      <div>
        <p><strong>Age:</strong> ${plan.input.age} years</p>
        <p><strong>Gender:</strong> ${capitalize(plan.input.gender)}</p>
        <p><strong>Height:</strong> ${plan.input.height} cm</p>
        <p><strong>Weight:</strong> ${plan.input.weight} kg</p>
      </div>
      <div>
        <p><strong>BMI:</strong> ${plan.bmi} <span class="bmi-badge ${plan.bmiCategory}">${capitalize(plan.bmiCategory)}</span></p>
        <p><strong>BMR:</strong> ${plan.bmr} kcal/day</p>
        <p><strong>TDEE:</strong> ${plan.tdee} kcal/day</p>
        <p><strong>Goal:</strong> ${formatGoal(plan.input.goal)}</p>
        <p><strong>Duration:</strong> ${plan.input.duration} Days (${Math.ceil(plan.input.duration/7)} Weeks)</p>
      </div>
    </div>
    <h4>🏷️ Client Type: ${plan.clientType}</h4>
    <div class="callout"><p>${plan.problemAnalysis}</p></div>
  `, true);

  // 2. Diet Plan
  container.innerHTML += buildResultCard('🍽️', 'Diet Plan Overview', `
    <h4>📊 Daily Macro Targets</h4>
    <div class="macro-grid">
      <div class="macro-card calories">
        <span class="macro-val">${plan.calories}</span>
        <span class="macro-label">Kcal</span>
      </div>
      <div class="macro-card protein">
        <span class="macro-val">${plan.dietPlan.protein}g</span>
        <span class="macro-label">Protein</span>
      </div>
      <div class="macro-card carbs">
        <span class="macro-val">${plan.dietPlan.carbs}g</span>
        <span class="macro-label">Carbohydrates</span>
      </div>
      <div class="macro-card fats">
        <span class="macro-val">${plan.dietPlan.fats}g</span>
        <span class="macro-label">Fats</span>
      </div>
    </div>
    <div class="callout" style="border-left: 3px solid var(--accent-1)"><strong>Strategy:</strong> ${plan.dietPlan.strategy} — ${plan.caloricStrategy}</div>
    <h4>🍛 Sample Meal Plan</h4>
    <table class="meal-table">
      <thead><tr><th>Time</th><th>Meal</th><th>Items</th><th>Kcal</th><th>Protein</th></tr></thead>
      <tbody>${plan.dietPlan.meals.map(m => `<tr><td><strong>${m.time}</strong></td><td>${m.name}</td><td>${m.items}</td><td>${m.calories}</td><td>${m.protein}</td></tr>`).join('')}</tbody>
    </table>
    <h4>💊 Supplements</h4><p>${plan.dietPlan.supplements}</p>
    <h4>💧 Hydration</h4><p>${plan.dietPlan.hydration}</p>
    <h4>💡 Diet Tips</h4><ul>${plan.dietPlan.tips.map(t => `<li>${t}</li>`).join('')}</ul>
  `, true);

  // 3. Workout Overview
  let workoutHTML = `
    <div class="callout"><strong>Split:</strong> ${plan.workoutPlan.split}<br><strong>Schedule:</strong> ${plan.workoutPlan.schedule}</div>
    <p style="margin:.8rem 0;color:var(--text-secondary)">${plan.workoutPlan.note}</p>
    <h4>🫀 Cardio</h4>
    <p><strong>Type:</strong> ${plan.workoutPlan.cardio.type} | <strong>Frequency:</strong> ${plan.workoutPlan.cardio.frequency}</p>
    <p>${plan.workoutPlan.cardio.options}</p>
    <div class="callout"><strong>📈 Progressive Overload:</strong> ${plan.workoutPlan.progressionTip}</div>
  `;
  container.innerHTML += buildResultCard('🏋️', 'Workout Plan Overview', workoutHTML, false);

  // 4. ★ DAY-BY-DAY PLAN — THE BIG NEW FEATURE
  container.innerHTML += buildResultCard('📅', `Complete ${plan.input.duration}-Day Plan`, renderDayByDay(plan), true);

  // 5. Daily Routine (Timeline UI)
  let routineHTML = `
    <div class="callout"><strong>Best workout timing:</strong> ${plan.dailyRoutine.workoutTiming}<br><strong>Sleep target:</strong> ${plan.dailyRoutine.sleepTarget}</div>
    <div class="timeline">
      ${plan.dailyRoutine.routine.map((r, idx) => `
        <div class="timeline-item ${idx === 0 || r.activity.includes('Workout') ? 'important' : ''}">
          <span class="timeline-time">${r.time}</span>
          <div class="timeline-content">
            <div class="timeline-activity">${r.activity}</div>
            <div class="timeline-detail">${r.detail}</div>
          </div>
        </div>
      `).join('')}
    </div>`;
  container.innerHTML += buildResultCard('⏰', 'Daily Personalized Routine', routineHTML, false);

  // 6. Progress Strategy
  let progressHTML = '';
  plan.progressStrategy.forEach(s => { progressHTML += `<h4>📌 ${s.title}</h4><p>${s.detail}</p>`; });
  container.innerHTML += buildResultCard('📊', 'Progress Tracking Strategy', progressHTML, false);

  // 7. Mistakes
  let mistakesHTML = '<div style="display:grid;gap:.8rem;">';
  plan.mistakes.forEach((m, i) => {
    mistakesHTML += `<div class="callout-warn"><strong>❌ Mistake #${i+1}: ${m.mistake}</strong><p style="margin-top:.3rem">${m.why}</p></div>`;
  });
  mistakesHTML += '</div>';
  container.innerHTML += buildResultCard('⚠️', 'Common Mistakes to Avoid', mistakesHTML, false);

  // 8. AI Strategy Analysis
  if (plan.medicalAnalysis) {
    container.innerHTML += buildResultCard('🛡️', '<span class="ai-pulse"></span> AI Professional Strategy & Safety', renderFitnessAnalysis(plan.medicalAnalysis), true);
  }

  // Show results
  document.getElementById('form-section').style.display = 'none';
  document.getElementById('results-section').style.display = 'block';
  document.getElementById('results-section').scrollIntoView({ behavior: 'smooth' });

  // Add toggle listeners
  document.querySelectorAll('.result-card-header').forEach(h => {
    h.addEventListener('click', () => h.closest('.result-card').classList.toggle('open'));
  });

  // Add week accordion listeners
  document.querySelectorAll('.week-header').forEach(h => {
    h.addEventListener('click', () => h.closest('.week-accordion').classList.toggle('open'));
  });

  // Add Day Completion listeners
  document.querySelectorAll('.day-card').forEach(card => {
    card.addEventListener('click', () => card.classList.toggle('completed'));
  });

  window.__currentPlan = plan;
}

/* ════════════════════════════════════════════════
   RENDER DAY-BY-DAY
   ════════════════════════════════════════════════ */
function renderDayByDay(plan) {
  const { dayByDay, phases, input } = plan;
  const totalWeeks = Math.ceil(input.duration / 7);
  let html = '';

  // Phase progress bar
  html += '<div class="phase-progress">';
  for (let w = 1; w <= totalWeeks; w++) {
    html += `<div class="phase-progress-seg filled" title="Week ${w}"></div>`;
  }
  html += '</div>';

  let currentPhase = '';

  for (let w = 1; w <= totalWeeks; w++) {
    const weekDays = dayByDay.filter(d => d.weekNum === w);
    const phase = getPhaseForWeek(phases, w);

    // Phase banner when phase changes
    if (phase.name !== currentPhase) {
      currentPhase = phase.name;
      html += `
        <div class="phase-banner">
          <span class="phase-badge">Phase: ${phase.name}</span>
          <div class="phase-info">
            <h4>${phase.name} — ${phase.intensityLabel} Intensity</h4>
            <p>${phase.desc}${phase.calAdjust !== 0 ? ` | Calories adjusted: ${phase.calAdjust > 0 ? '+' : ''}${phase.calAdjust} kcal` : ''}</p>
          </div>
        </div>`;
    }

    // Week summary
    const workoutDays = weekDays.filter(d => !d.isRest && d.typeCss !== 'cardio' && d.typeCss !== 'rest').length;
    const restDays = 7 - workoutDays;

    html += `
      <div class="week-accordion ${w === 1 ? 'open' : ''}">
        <div class="week-header">
          <span class="week-num">WEEK ${w}</span>
          <span class="week-title">Days ${weekDays[0]?.dayNum || ''}–${weekDays[weekDays.length-1]?.dayNum || ''}</span>
          <span class="week-summary">${workoutDays} training · ${restDays} rest/recovery</span>
          <span class="week-chevron">▼</span>
        </div>
        <div class="week-body">
          <div class="days-grid">`;

    weekDays.forEach(day => {
      const isRestOrCardio = day.typeCss === 'rest' || day.typeCss === 'cardio';

      html += `<div class="day-card ${isRestOrCardio ? 'rest-day' : ''}">`;
      html += `<div class="day-card-head">
        <span class="day-num">${day.dayNum}</span>
        <span class="day-label">${day.dayName}</span>
        <span class="day-type-badge ${day.typeCss}">${day.type}</span>
      </div>`;

      html += `<div class="day-card-content">`;

      if (isRestOrCardio) {
        html += `<p>${day.note || '😴 Full rest day. Sleep well, recover, and grow.'}</p>`;
      } else {
        // Exercises
        if (day.exercises.length > 0) {
          html += `<div class="exercise-mini">`;
          html += `<div class="exercise-mini-title">Exercises</div>`;
          html += `<ul class="exercise-mini-list">`;
          day.exercises.forEach(ex => {
            html += `<li><span class="ex-name">${ex.name}</span><span class="ex-detail">${ex.setsReps}</span></li>`;
          });
          html += `</ul></div>`;
        }

        // Progression note
        if (day.progressionNote) {
          html += `<p style="font-size:.75rem;color:var(--accent-2);margin:.4rem 0 0">${day.progressionNote}</p>`;
        }

        // Medical modification note
        if (day.medicalNote) {
          html += `<p style="font-size:.75rem;color:#ff9f43;margin:.4rem 0 0;font-weight:600">${day.medicalNote}</p>`;
        }
      }

      // Diet summary for every day
      if (day.dietSummary) {
        html += `<div class="day-diet-summary">
          <div class="diet-title">🍽️ Nutrition</div>
          <p><span class="diet-calories">${day.calories} kcal</span> · ${day.protein}g protein${day.dietSummary.note || ''}</p>
          <p style="margin-top:2px">${day.dietSummary.meals}</p>
        </div>`;
      }

      html += `</div></div>`;
    });

    html += `</div></div></div>`;
  }

  return html;
}

function renderRoadmap(plan) {
  const { phases, input } = plan;
  const nodes = phases.map((p, i) => `
    <div class="growth-node ${i === 0 ? 'active' : ''}">
      <div class="node-circle">${i === 0 ? '🚀' : (i === phases.length - 1 ? '🏆' : '⚡')}</div>
      <div class="node-label">${p.name}</div>
    </div>
  `).join('');

  return `
    <div class="roadmap-container">
      <div class="roadmap-header">
        <div class="roadmap-title">🎯 Transformation Roadmap</div>
        <div class="phase-badge">${input.duration} Day Program</div>
      </div>
      <div class="growth-path">
        ${nodes}
      </div>
      <div class="roadmap-stats">
        <div class="r-stat">
          <span class="r-stat-val">${Math.ceil(input.duration / 7)}</span>
          <span class="r-stat-label">Weeks Total</span>
        </div>
        <div class="r-stat">
          <span class="r-stat-val">${plan.phases.length}</span>
          <span class="r-stat-label">Key Phases</span>
        </div>
        <div class="r-stat">
          <span class="r-stat-val">Check-in</span>
          <span class="r-stat-label">Daily Tracking</span>
        </div>
      </div>
    </div>
  `;
}

function renderDailyFocus(plan) {
  const today = plan.dayByDay[0];
  const icon = today.isRest ? '😴' : (today.type.includes('Legs') ? '🦵' : (today.type.includes('Push') ? '🎯' : '💪'));
  
  return `
    <div class="daily-focus-card" id="today-focus">
      <div class="focus-icon">${icon}</div>
      <div class="focus-content">
        <div class="focus-tag">Today's Focus: Day 1</div>
        <h3 class="focus-title">${today.type} Session</h3>
        <p class="focus-desc">${today.isRest ? 'Active recovery is where the growth happens. Focus on total body relaxation, stretching, and hitting your hydration goals.' : `Targeting ${today.exercises.length} key exercises today. Maintain high intensity and hit your target of ${today.calories} kcal.`}</p>
      </div>
      <button class="btn btn-primary" id="focus-complete-btn" onclick="toggleTodayComplete(this)">
        <span class="btn-text">⚡ Complete Today</span>
      </button>
    </div>
  `;
}

// Global helper for the inline onclick (or we can attach properly in renderResults)
window.toggleTodayComplete = function(btn) {
  const card = document.querySelector('.day-card'); // First day card
  if (card) {
    card.classList.add('completed');
    btn.style.opacity = '0.6';
    btn.innerHTML = '✅ Finished';
    btn.disabled = true;
    
    // Smooth scroll to the day card to show it's marked
    setTimeout(() => {
      card.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 500);
  }
};

function buildResultCard(icon, title, bodyHTML, openByDefault = false) {
  return `
    <div class="result-card ${openByDefault ? 'open' : ''}">
      <div class="result-card-header">
        <span class="card-icon-lg">${icon}</span>
        <h3>${title}</h3>
        <span class="chevron">▼</span>
      </div>
      <div class="result-card-body">
        ${bodyHTML}
      </div>
    </div>`;
}

/* ════════════════════════════════════════════════
   RENDER FITNESS ANALYSIS (AI-Powered)
   ════════════════════════════════════════════════ */
function renderFitnessAnalysis(a) {
  const severityIcons = { none: '⚪', mild: '🟢', moderate: '🟡', severe: '🟠', critical: '🔴' };
  const severityDescs = {
    mild: 'Low risk — You can train with minor modifications.',
    moderate: 'Moderate risk — Significant modifications needed. Listen to your body.',
    severe: 'High risk — Limited training recommended. Doctor clearance required.',
    critical: 'CRITICAL — Intense exercise may be dangerous. Medical clearance is mandatory.'
  };

  let html = '';

  // Severity Banner
  html += `
    <div class="medical-severity ${a.severity}">
      <span class="severity-icon">${severityIcons[a.severity] || '🟡'}</span>
      <div class="severity-details">
        <div class="severity-label ${a.severity}">Severity: ${(a.severity || 'moderate').toUpperCase()}</div>
        <div class="severity-desc">${severityDescs[a.severity] || severityDescs.moderate}</div>
      </div>
    </div>`;

  // Condition Summary
  html += `
    <div class="strategy-grid">
      <div class="strategy-block">
        <h4>🔍 Condition: ${a.conditionName || 'None'}</h4>
        <div class="callout">
          <p>${a.summary || 'No detailed analysis available.'}</p>
        </div>
      </div>
      <div class="strategy-block">
        <h4>⚙️ AI Workout Architect</h4>
        <div class="callout" style="border-left-color: var(--accent-2)">
          <p><strong>Recommended Split:</strong> <span class="phase-badge">${(a.recommendedSplit || 'ppl').toUpperCase().replace('_', ' ')}</span></p>
          <p style="margin-top:8px">${a.splitReasoning || 'Optimized for your experience level and goals.'}</p>
        </div>
      </div>
    </div>`;

  // Max Intensity Warning
  if (!a.canWorkoutIntensely) {
    html += `
      <div class="callout-warn" style="margin:1rem 0">
        <strong>⚠️ INTENSITY RESTRICTION</strong>
        <p style="margin-top:.3rem">Based on your condition, <strong>intense/heavy training is NOT recommended</strong>. Maximum recommended intensity: <strong>${(a.maxRecommendedIntensity || 'moderate').toUpperCase()}</strong>. Your day-by-day plan has been automatically adjusted.</p>
      </div>`;
  }

  // Doctor Consultation
  if (a.shouldConsultDoctor) {
    html += `
      <div class="doctor-callout">
        <span class="doc-icon">👨‍⚕️</span>
        <div class="doc-text">
          <strong>⚕️ Doctor Consultation Required</strong>
          <p>Given your condition, we strongly recommend getting medical clearance before starting this program. A specialist can provide personalized modifications and ensure your safety.</p>
          ${a.doctorType ? `<span class="doc-type">Recommended: ${a.doctorType}</span>` : ''}
        </div>
      </div>`;
  }

  // Exercise Modifications Grid
  html += '<h4>🏋️ Exercise Modifications</h4>';
  html += '<div class="mod-grid">';

  if (a.exercisesToAvoid && a.exercisesToAvoid.length > 0) {
    html += `
      <div class="mod-block avoid-block">
        <div class="mod-block-title avoid">🚫 Exercises to AVOID</div>
        <ul>${a.exercisesToAvoid.map(e => `<li>${e}</li>`).join('')}</ul>
      </div>`;
  }

  if (a.safeExercises && a.safeExercises.length > 0) {
    html += `
      <div class="mod-block safe-block">
        <div class="mod-block-title safe">✅ Safe & Recommended</div>
        <ul>${a.safeExercises.map(e => `<li>${e}</li>`).join('')}</ul>
      </div>`;
  }

  if (a.exerciseModifications && a.exerciseModifications.length > 0) {
    html += `
      <div class="mod-block warn-block">
        <div class="mod-block-title warn">🔄 Modifications</div>
        <ul>${a.exerciseModifications.map(e => `<li>${e}</li>`).join('')}</ul>
      </div>`;
  }

  if (a.warnings && a.warnings.length > 0) {
    html += `
      <div class="mod-block avoid-block">
        <div class="mod-block-title avoid">⚠️ Critical Warnings</div>
        <ul>${a.warnings.map(e => `<li>${e}</li>`).join('')}</ul>
      </div>`;
  }

  html += '</div>'; // end mod-grid

  // Diet Recommendations
  html += '<h4>🍽️ Dietary Adjustments for Your Condition</h4>';

  if (a.dietRecommendations && a.dietRecommendations.length > 0) {
    html += `<ul style="margin-bottom:.8rem">${a.dietRecommendations.map(r => `<li>${r}</li>`).join('')}</ul>`;
  }

  html += '<div class="mod-grid">';
  if (a.foodsToAvoid && a.foodsToAvoid.length > 0) {
    html += `
      <div class="mod-block avoid-block">
        <div class="mod-block-title avoid">🚫 Foods to Limit/Avoid</div>
        <ul>${a.foodsToAvoid.map(f => `<li>${f}</li>`).join('')}</ul>
      </div>`;
  }
  if (a.foodsToInclude && a.foodsToInclude.length > 0) {
    html += `
      <div class="mod-block safe-block">
        <div class="mod-block-title safe">✅ Foods to Include</div>
        <ul>${a.foodsToInclude.map(f => `<li>${f}</li>`).join('')}</ul>
      </div>`;
  }
  html += '</div>';

  // Rest Days
  if (a.restDaysPerWeek) {
    html += `
      <div class="callout" style="margin-top:1rem">
        <strong>😴 Rest Requirement:</strong> Minimum <strong>${a.restDaysPerWeek} rest days per week</strong> recommended for your condition.
      </div>`;
  }

  // Additional Notes
  if (a.additionalNotes) {
    html += `<h4>📝 Additional Notes</h4><p>${a.additionalNotes}</p>`;
  }

  // AI Source Attribution
  html += `
    <div class="ai-source">
      <span>Powered by</span>
      <span class="gemini-tag">Google Gemini AI</span>
      <span>· ${a._source === 'gemini' ? 'Live analysis' : 'Fallback mode'}</span>
      <span style="margin-left:auto">⚠️ Not a substitute for professional medical advice</span>
    </div>`;

  return html;
}

function downloadPlan() {
  const element = document.getElementById('results-section');
  const btn = document.getElementById('download-btn');
  const originalBtnText = btn.innerHTML;

  // Show loading state on button
  btn.innerHTML = '<span class="spinner"></span> Generating...';
  btn.disabled = true;

  // Temporarily open all cards for PDF generation
  const cards = document.querySelectorAll('.result-card, .week-accordion');
  const openedCards = [];
  cards.forEach(c => {
    if (!c.classList.contains('open')) {
      c.classList.add('open');
      openedCards.push(c);
    }
  });

  const opt = {
    margin: [10, 10],
    filename: `FitForge_Plan_${new Date().toISOString().slice(0,10)}.pdf`,
    image: { type: 'jpeg', quality: 0.98 },
    html2canvas: { 
      scale: 2, 
      backgroundColor: '#0a0a0f',
      useCORS: true,
      logging: false
    },
    jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
    pagebreak: { mode: ['avoid-all', 'css', 'legacy'] }
  };

  // Generate PDF
  html2pdf().set(opt).from(element).save().then(() => {
    // Restore buttons and card states
    btn.innerHTML = originalBtnText;
    btn.disabled = false;
    openedCards.forEach(c => c.classList.remove('open'));
  }).catch(err => {
    console.error('PDF Error:', err);
    alert('Failed to generate PDF. Please try again.');
    btn.innerHTML = originalBtnText;
    btn.disabled = false;
  });
}

function restart() {
  document.getElementById('results-section').style.display = 'none';
  document.getElementById('form-section').style.display = 'block';
  document.getElementById('fitness-form').reset();
  document.getElementById('commitment-val').textContent = '7';
  goToStep(1);
  document.getElementById('hero').scrollIntoView({ behavior: 'smooth' });
}

/* ════════════════════════════════════════════════
   HELPERS
   ════════════════════════════════════════════════ */
function capitalize(str) { return str.charAt(0).toUpperCase() + str.slice(1); }
function formatGoal(g) {
  return { fat_loss: '🔥 Fat Loss', muscle_gain: '💪 Muscle Gain', recomposition: '⚖️ Body Recomposition' }[g] || g;
}
