// Strength Allocation Performance Review — MVP (v6)
// Single-page app with in-browser state (localStorage). No auth. No backend.
// Focus: Option 1 — points represent where impact was most visible this cycle.
// New design:
// - Max 5 strengths (max 5 non-zero attributes)
// - Max per skill = 5 points
// - Tiered point budgets by rating: 8/10/12/15/18
// - Meets+ requires ≥1 attribute at 4+
// - Exceeds+ requires ≥2 attributes at 4+
// - Max 2 attributes at 5
// - Managers can view prior cycle allocations (read-only) + delta.

(function(){
  'use strict';
// ---------- Boot + Fatal error handling ----------
function showFatal(err){
  try{
    const msg = (err && (err.stack || err.message)) ? (err.stack || err.message) : String(err || 'Unknown error');
    const content = document.getElementById('content');
    if(content){
      content.innerHTML = `
        <div class="card">
          <div style="font-weight:900; font-size:16px">Something went wrong</div>
          <div class="muted" style="margin-top:8px">
            The app hit a JavaScript error during startup. This is usually caused by a missing or mismatched file upload.
          </div>
          <div class="bootError__code" style="margin-top:12px"><code>${escapeHtml(msg)}</code></div>
          <div class="muted small" style="margin-top:12px">
            GitHub Pages tips:
            <ul style="margin:6px 0 0 18px">
              <li>Ensure <b>index.html</b>, <b>styles.css</b>, <b>app.js</b> are in the same folder GitHub Pages serves.</li>
              <li>Hard refresh (Cmd/Ctrl+Shift+R) to clear cached files.</li>
              <li>Open DevTools → Console for details.</li>
            </ul>
          </div>
        </div>
      `;
    }
    const bootErr = document.getElementById('bootError');
    if(bootErr) bootErr.hidden = false;
  }catch(_e){
    // As a last resort, do nothing.
  }
}

window.addEventListener('error', (e) => {
  if(e && e.error) showFatal(e.error);
});
window.addEventListener('unhandledrejection', (e) => {
  if(e && e.reason) showFatal(e.reason);
});

function bind(sel, evt, fn){
  const el = document.querySelector(sel);
  if(el) el.addEventListener(evt, fn);
  return el;
}

  const STORAGE_KEY = 'hr_strength_allocation_mvp_v7';

  // ---------- Seed data ----------
  function seedState(){
    const attributes = [
      { id: 'analytical', name: 'Analytical Problem Solving',
        desc: 'Diagnoses issues, uses data, applies structured thinking, reaches sound conclusions.',
        examples: [
          'Breaks ambiguous problems into testable hypotheses',
          'Uses data to drive decisions and reduce risk',
          'Synthesizes insights into a clear recommendation'
        ]
      },
      { id: 'execution', name: 'Execution & Reliability',
        desc: 'Delivers outcomes with discipline: prioritizes, plans, follows through, maintains quality.',
        examples: [
          'Ships on time with predictable quality',
          'Proactively surfaces risks and mitigations',
          'Creates clarity through planning and ownership'
        ]
      },
      { id: 'influence', name: 'Communication & Influence',
        desc: 'Communicates clearly and persuades; aligns stakeholders and drives decisions.',
        examples: [
          'Writes crisp updates and proposals',
          'Influences outcomes without authority',
          'Tailors communication to audience and context'
        ]
      },
      { id: 'collaboration', name: 'Collaboration & Team Enablement',
        desc: 'Builds trust and enables others; navigates conflict and improves team effectiveness.',
        examples: [
          'Unblocks others and shares context early',
          'Constructively handles conflict and tradeoffs',
          'Raises the bar via peer support and mentoring'
        ]
      },
      { id: 'customer', name: 'Customer / Client Value',
        desc: 'Understands needs (internal/external) and delivers value; improves customer outcomes.',
        examples: [
          'Turns customer needs into shipped outcomes',
          'Improves satisfaction, adoption, retention, or service quality',
          'Anticipates stakeholder concerns and addresses them'
        ]
      },
      { id: 'adaptability', name: 'Learning Agility & Adaptability',
        desc: 'Learns quickly and adapts under change; responds effectively to new constraints.',
        examples: [
          'Learns new tools/skills and applies them fast',
          'Adjusts plans when requirements shift',
          'Stays effective under uncertainty'
        ]
      },
      { id: 'improvement', name: 'Innovation & Continuous Improvement',
        desc: 'Improves systems and methods; simplifies, automates, and creates better approaches.',
        examples: [
          'Eliminates recurring pain through process improvements',
          'Automates manual work to reduce cycle time',
          'Introduces ideas that materially improve outcomes'
        ]
      },
      { id: 'leadership', name: 'Leadership & Judgment',
        desc: 'Shows ownership and good judgment; coaches others and makes values-based calls.',
        examples: [
          'Makes hard calls with clear rationale',
          'Coaches teammates and sets direction',
          'Balances speed, quality, and risk appropriately'
        ]
      },
    ];

    const jobFamilySkillCatalog = {
      'Strategy': [
        { id:'market-modeling', name:'Market Modeling', desc:'Frames markets, segmentation, and competitive structure.' },
        { id:'scenario-planning', name:'Scenario Planning', desc:'Builds options and risk-adjusted scenarios.' },
        { id:'executive-storytelling', name:'Executive Storytelling', desc:'Turns analysis into clear recommendations for leaders.' },
        { id:'portfolio-prioritization', name:'Portfolio Prioritization', desc:'Ranks bets and tradeoffs across opportunities.' },
        { id:'financial-framing', name:'Financial Framing', desc:'Connects recommendations to economics and ROI.' }
      ],
      'Product': [
        { id:'roadmap-judgment', name:'Roadmap Judgment', desc:'Balances customer value, strategy, and feasibility.' },
        { id:'discovery-design', name:'Discovery & Experimentation', desc:'Runs discovery, tests assumptions, and learns quickly.' },
        { id:'cross-functional-leadership', name:'Cross-functional Leadership', desc:'Aligns teams and drives product outcomes.' },
        { id:'go-to-market-readiness', name:'Go-to-Market Readiness', desc:'Connects launches to enablement and adoption.' },
        { id:'product-analytics', name:'Product Analytics', desc:'Uses product signals to improve decisions.' }
      ],
      'Sales': [
        { id:'pipeline-creation', name:'Pipeline Creation', desc:'Builds and advances qualified pipeline.' },
        { id:'deal-strategy', name:'Deal Strategy', desc:'Shapes multi-threaded deals and close plans.' },
        { id:'executive-presence', name:'Executive Presence', desc:'Builds trust with senior buyers and sponsors.' },
        { id:'forecast-discipline', name:'Forecast Discipline', desc:'Maintains disciplined forecasting and inspection.' },
        { id:'commercial-negotiation', name:'Commercial Negotiation', desc:'Navigates pricing, packaging, and negotiation.' }
      ],
      'Engineering': [
        { id:'system-design', name:'System Design', desc:'Designs durable systems and thoughtful architectures.' },
        { id:'code-quality', name:'Code Quality', desc:'Maintains maintainable, reliable implementation quality.' },
        { id:'developer-velocity', name:'Developer Velocity', desc:'Removes friction and improves delivery speed.' },
        { id:'reliability-engineering', name:'Reliability Engineering', desc:'Builds resilient, observable systems.' },
        { id:'technical-mentorship', name:'Technical Mentorship', desc:'Raises the craft and capabilities of peers.' }
      ],
      'Client Services': [
        { id:'retention-management', name:'Retention Management', desc:'Protects renewals and grows account health.' },
        { id:'implementation-rigor', name:'Implementation Rigor', desc:'Delivers high-quality onboarding and rollout.' },
        { id:'stakeholder-trust', name:'Stakeholder Trust', desc:'Builds durable client confidence.' },
        { id:'issue-resolution', name:'Issue Resolution', desc:'Handles escalations and complex service moments.' },
        { id:'adoption-activation', name:'Adoption & Activation', desc:'Drives usage and value realization.' }
      ],
      'Finance': [
        { id:'forecasting', name:'Forecasting', desc:'Builds accurate forecasts and forward views.' },
        { id:'variance-analysis', name:'Variance Analysis', desc:'Explains changes and drivers with rigor.' },
        { id:'capital-allocation', name:'Capital Allocation', desc:'Frames investment tradeoffs clearly.' },
        { id:'board-readiness', name:'Board Readiness', desc:'Prepares clean materials for executive review.' },
        { id:'controls-discipline', name:'Controls Discipline', desc:'Maintains controls, compliance, and precision.' }
      ],
      'Operations': [
        { id:'operating-cadence', name:'Operating Cadence', desc:'Runs rhythms, cadences, and governance.' },
        { id:'process-design', name:'Process Design', desc:'Designs efficient scalable workflows.' },
        { id:'program-management', name:'Program Management', desc:'Leads cross-functional program delivery.' },
        { id:'risk-management', name:'Risk Management', desc:'Identifies and mitigates operational risk.' },
        { id:'service-level-design', name:'Service Level Design', desc:'Defines measurable operational standards.' }
      ],
      'People': [
        { id:'manager-coaching', name:'Manager Coaching', desc:'Helps leaders improve feedback and team health.' },
        { id:'talent-planning', name:'Talent Planning', desc:'Builds succession and organizational plans.' },
        { id:'org-design', name:'Org Design', desc:'Shapes team structures and role clarity.' },
        { id:'change-management', name:'Change Management', desc:'Guides adoption through change.' },
        { id:'employee-relations', name:'Employee Relations', desc:'Navigates sensitive people matters thoughtfully.' }
      ],
      'Marketing': [
        { id:'positioning', name:'Positioning', desc:'Creates sharp, differentiated market positioning.' },
        { id:'campaign-optimization', name:'Campaign Optimization', desc:'Improves campaign performance through learning.' },
        { id:'narrative-design', name:'Narrative Design', desc:'Crafts narratives that move buyers and users.' },
        { id:'content-operations', name:'Content Operations', desc:'Builds repeatable content systems.' },
        { id:'funnel-analytics', name:'Funnel Analytics', desc:'Connects funnel data to decisions.' }
      ],
      'Design': [
        { id:'interaction-design', name:'Interaction Design', desc:'Designs clear, usable interaction patterns.' },
        { id:'research-synthesis', name:'Research Synthesis', desc:'Turns qualitative research into design action.' },
        { id:'design-systems', name:'Design Systems', desc:'Builds scalable reusable design foundations.' },
        { id:'visual-craft', name:'Visual Craft', desc:'Delivers polished visual execution.' },
        { id:'service-blueprinting', name:'Service Blueprinting', desc:'Maps experiences across channels and teams.' }
      ],
      'Data': [
        { id:'data-modeling', name:'Data Modeling', desc:'Creates clear durable data structures.' },
        { id:'experimentation', name:'Experimentation', desc:'Designs tests and interprets results.' },
        { id:'decision-support', name:'Decision Support', desc:'Turns data into decisions leaders can use.' },
        { id:'ml-application', name:'ML Application', desc:'Applies predictive methods to real business problems.' },
        { id:'data-governance', name:'Data Governance', desc:'Improves trust, quality, and stewardship.' }
      ]
    };

    // Small tiered point budgets by rating
    const ratingLevels = [
      { id: 'r1', order: 1, label: 'Does not meet expectations', points: 8,
        desc: 'Performance does not meet role expectations; significant improvement required.'
      },
      { id: 'r2', order: 2, label: 'Meets some expectations', points: 10,
        desc: 'Performance meets some expectations but is inconsistent or missing key requirements.'
      },
      { id: 'r3', order: 3, label: 'Meets expectations', points: 12,
        desc: 'Performance consistently meets role expectations.'
      },
      { id: 'r4', order: 4, label: 'Exceeds expectations', points: 15,
        desc: 'Performance frequently exceeds role expectations and delivers strong impact.'
      },
      { id: 'r5', order: 5, label: 'Significantly exceeds expectations', points: 18,
        desc: 'Consistently exceptional performance; outsized impact and exemplary role model.'
      },
    ];

    // Core constraints (your final model)
    const constraints = {
      maxStrengthsNonZero: 5,
      maxPointsPerSkill: 5,
      meetsPlusMinFourCount: 1,
      exceedsPlusMinFourCount: 2,
      maxFiveCount: 2,
      evidenceRequiredTopN: 2,
      evidenceMinPerAttr: 1,
      growthFocusMin: 1,
      growthFocusMax: 2,
      jobMaxStrengthsNonZero: 3,
      jobMaxPointsPerSkill: 3,
      jobMeetsPlusMinThreeCount: 1,
      jobExceedsPlusMinThreeCount: 2
    };

    const cycles = {
      current: { id: 'c_2026_h1', name: 'H1 2026 Performance Cycle (Demo)', startDate: '2026-01-01', endDate: '2026-06-30' },
      previous: { id: 'c_2025_h2', name: 'H2 2025 Performance Cycle (Demo)', startDate: '2025-07-01', endDate: '2025-12-31' }
    };

    // --- Deterministic pseudo-random (stable demo) ---
    let _seed = 42;
    function rand(){
      _seed = (_seed * 1664525 + 1013904223) >>> 0;
      return _seed / 4294967296;
    }
    function pick(arr){ return arr[Math.floor(rand() * arr.length)]; }
    function clampInt(n, lo, hi){ return Math.max(lo, Math.min(hi, Math.round(n))); }
    function weightedPick(items){
      // items: [{id, w}]
      const total = items.reduce((s,x)=>s + x.w, 0) || 1;
      let r = rand() * total;
      for(const it of items){
        r -= it.w;
        if(r <= 0) return it.id;
      }
      return items[items.length-1].id;
    }
    function uniqueId(prefix){
      return `${prefix}_${Math.random().toString(36).slice(2,9)}${Math.floor(rand()*1000)}`;
    }
    function nowIso(){ return new Date().toISOString(); }
    const emptyAlloc = () => Object.fromEntries(attributes.map(a => [a.id, 0]));

    function attrNameLocal(attrId){ const a = attributes.find(x => x.id === attrId); return a ? a.name : attrId; }
    function countEqualLocal(alloc, value){ return Object.values(alloc || {}).filter(v => (Number(v)||0) === value).length; }


    // --- People + hierarchy (50 complete reviews) ---
    const firstNames = ['Avery','Jordan','Sam','Taylor','Morgan','Casey','Riley','Quinn','Parker','Drew','Jamie','Rowan','Cameron','Alex','Reese','Sydney','Kendall','Emerson','Harper','Logan','Blake','Dakota','Skyler','Hayden','Ari','Sage','Noah','Mila','Liam','Emma','Olivia','Ethan','Sophia','Isabella','Lucas','Mason','Amelia','Charlotte','Aiden','Ella'];
    const lastNames = ['Lee','Patel','Kim','Rivera','Chen','Nguyen','Garcia','Martinez','Johnson','Williams','Brown','Davis','Miller','Wilson','Moore','Taylor','Anderson','Thomas','Jackson','White','Harris','Martin','Thompson','Clark','Lewis','Robinson','Walker','Hall','Young','Allen','King','Wright','Scott','Green','Baker','Adams','Nelson','Carter','Mitchell','Perez'];
    let nameIdx = 0;
    function makeName(){
      const fn = firstNames[nameIdx % firstNames.length];
      const ln = lastNames[Math.floor(nameIdx / firstNames.length) % lastNames.length];
      nameIdx += 1;
      return `${fn} ${ln}`;
    }

    const u_dir = { id: 'u_dir', name: makeName(), title: 'VP, Business Operations', team: 'Executive', jobFamily: 'Operations', role: 'LEADER', managerId: null };

    const managers = [
      { id: 'u_m1', name: makeName(), title: 'Strategy Manager', team: 'Strategy', jobFamily: 'Strategy', role: 'MANAGER', managerId: u_dir.id },
      { id: 'u_m2', name: makeName(), title: 'Group Product Manager', team: 'Product', jobFamily: 'Product', role: 'MANAGER', managerId: u_dir.id },
      { id: 'u_m3', name: makeName(), title: 'Sales Manager', team: 'Sales', jobFamily: 'Sales', role: 'MANAGER', managerId: u_dir.id },
      { id: 'u_m4', name: makeName(), title: 'Engineering Manager', team: 'Engineering', jobFamily: 'Engineering', role: 'MANAGER', managerId: u_dir.id },
      { id: 'u_m5', name: makeName(), title: 'Client Services Manager', team: 'Client Services', jobFamily: 'Client Services', role: 'MANAGER', managerId: u_dir.id },
    ];

    const u_hr = { id: 'u_hr', name: makeName(), title: 'HR Business Partner', team: 'People', jobFamily: 'People', role: 'HR', managerId: u_dir.id };
    const u_fin = { id: 'u_fin', name: makeName(), title: 'Finance Partner', team: 'Finance', jobFamily: 'Finance', role: 'IC', managerId: u_dir.id };
    const u_mkt = { id: 'u_mkt', name: makeName(), title: 'Senior Product Marketing Manager', team: 'Marketing', jobFamily: 'Marketing', role: 'IC', managerId: u_dir.id };
    const u_dsn = { id: 'u_dsn', name: makeName(), title: 'Lead Product Designer', team: 'Design', jobFamily: 'Design', role: 'IC', managerId: u_dir.id };

    function makeIC(team, jobFamily, managerId, title){
      return { id: uniqueId('u'), name: makeName(), title, team, jobFamily, role: 'IC', managerId };
    }

    const reportBlueprints = {
      u_m1: [
        { team:'Strategy', jobFamily:'Strategy', title:'Senior Strategy Associate' },
        { team:'Strategy', jobFamily:'Strategy', title:'Market Intelligence Analyst' },
        { team:'Strategy', jobFamily:'Finance', title:'Finance Analyst' },
        { team:'Strategy', jobFamily:'Operations', title:'Business Operations Associate' },
        { team:'Strategy', jobFamily:'Marketing', title:'Growth Marketing Analyst' },
      ],
      u_m2: [
        { team:'Product', jobFamily:'Product', title:'Senior Product Manager' },
        { team:'Product', jobFamily:'Product', title:'Product Manager' },
        { team:'Product', jobFamily:'Product', title:'Product Analyst' },
        { team:'Product', jobFamily:'Design', title:'UX Designer' },
        { team:'Product', jobFamily:'Design', title:'Product Designer' },
        { team:'Product', jobFamily:'Design', title:'User Researcher' },
        { team:'Product', jobFamily:'Marketing', title:'Lifecycle Marketer' },
        { team:'Product', jobFamily:'Data', title:'Product Data Analyst' },
        { team:'Product', jobFamily:'Operations', title:'Product Operations Manager' },
      ],
      u_m3: [
        { team:'Sales', jobFamily:'Sales', title:'Enterprise Account Executive' },
        { team:'Sales', jobFamily:'Sales', title:'Account Executive' },
        { team:'Sales', jobFamily:'Sales', title:'Solutions Consultant' },
        { team:'Sales', jobFamily:'Sales', title:'Sales Development Representative' },
        { team:'Sales', jobFamily:'Sales', title:'Partner Manager' },
        { team:'Sales', jobFamily:'Operations', title:'Revenue Operations Analyst' },
        { team:'Sales', jobFamily:'Marketing', title:'Demand Generation Specialist' },
        { team:'Sales', jobFamily:'Client Services', title:'Customer Education Specialist' },
        { team:'Sales', jobFamily:'Strategy', title:'Market Development Analyst' },
      ],
      u_m4: [
        { team:'Engineering', jobFamily:'Engineering', title:'Staff Software Engineer' },
        { team:'Engineering', jobFamily:'Engineering', title:'Senior Backend Engineer' },
        { team:'Engineering', jobFamily:'Engineering', title:'Frontend Engineer' },
        { team:'Engineering', jobFamily:'Engineering', title:'DevOps Engineer' },
        { team:'Engineering', jobFamily:'Engineering', title:'QA Lead' },
        { team:'Engineering', jobFamily:'Data', title:'Data Engineer' },
        { team:'Engineering', jobFamily:'Data', title:'Machine Learning Engineer' },
        { team:'Engineering', jobFamily:'Operations', title:'Engineering Program Manager' },
        { team:'Engineering', jobFamily:'Design', title:'UX Engineer' },
      ],
      u_m5: [
        { team:'Client Services', jobFamily:'Client Services', title:'Customer Success Manager' },
        { team:'Client Services', jobFamily:'Client Services', title:'Implementation Specialist' },
        { team:'Client Services', jobFamily:'Client Services', title:'Strategic Client Lead' },
        { team:'Client Services', jobFamily:'Operations', title:'Support Operations Analyst' },
        { team:'Client Services', jobFamily:'People', title:'Learning & Development Partner' },
        { team:'Client Services', jobFamily:'Sales', title:'Solutions Enablement Specialist' },
        { team:'Client Services', jobFamily:'Data', title:'Retention Analyst' },
        { team:'Client Services', jobFamily:'Design', title:'Client Experience Designer' },
      ],
    };

    const employees = [u_dir, ...managers, u_hr, u_fin, u_mkt, u_dsn];
    Object.entries(reportBlueprints).forEach(([managerId, defs]) => {
      defs.forEach(def => employees.push(makeIC(def.team, def.jobFamily, managerId, def.title)));
    });

    if(employees.length !== 50){
      throw new Error(`Seed employee count mismatch: expected 50, got ${employees.length}`);
    }

    const PROFILE_BIASES = {
      'Emerging Leader': { leadership: 1.3, influence: 1.1, collaboration: 0.8 },
      'Technical Specialist': { analytical: 1.2, execution: 0.8, improvement: 1.1, leadership: -0.6 },
      'Customer Storyteller': { customer: 1.3, influence: 1.1, collaboration: 0.6 },
      'Adaptive Builder': { adaptability: 1.1, improvement: 1.0, execution: 0.6 },
      'Strategic Integrator': { analytical: 0.9, influence: 0.9, collaboration: 0.5, leadership: 0.4 },
      'Operational Backbone': { execution: 1.2, improvement: 0.9, collaboration: 0.5 },
      'Creative Catalyst': { customer: 0.8, influence: 0.8, improvement: 1.0, adaptability: 0.6 },
      'Scaled Operator': { execution: 1.0, analytical: 0.7, improvement: 0.7, leadership: 0.2 }
    };

    const PROFILE_OPTIONS = {
      'Strategy': ['Strategic Integrator','Emerging Leader','Operational Backbone'],
      'Product': ['Strategic Integrator','Customer Storyteller','Emerging Leader','Creative Catalyst'],
      'Sales': ['Customer Storyteller','Emerging Leader','Adaptive Builder'],
      'Engineering': ['Technical Specialist','Adaptive Builder','Scaled Operator'],
      'Client Services': ['Customer Storyteller','Adaptive Builder','Operational Backbone'],
      'Finance': ['Operational Backbone','Strategic Integrator','Technical Specialist'],
      'Operations': ['Scaled Operator','Operational Backbone','Emerging Leader'],
      'People': ['Emerging Leader','Customer Storyteller','Strategic Integrator'],
      'Marketing': ['Creative Catalyst','Customer Storyteller','Strategic Integrator'],
      'Design': ['Creative Catalyst','Customer Storyteller','Adaptive Builder'],
      'Data': ['Technical Specialist','Strategic Integrator','Adaptive Builder'],
    };

    function assignDemoProfile(emp, idx){
      const opts = PROFILE_OPTIONS[emp.jobFamily] || ['Strategic Integrator'];
      const roleBump = emp.role === 'LEADER' ? 5.5 : emp.role === 'MANAGER' ? 4.2 : 0;
      const titleBump = /Senior|Lead|Staff|Principal/.test(emp.title) ? 1.6 : /Associate|Analyst|Specialist|Representative/.test(emp.title) ? -0.5 : 0;
      const jitter = (rand() * 2.8) - 0.8;
      const tenure = Math.max(0.6, Math.round((roleBump + 2.4 + titleBump + jitter) * 10) / 10);
      const profileSeed = opts[(idx + Math.floor(rand()*opts.length)) % opts.length];
      const trajectory = rand() < 0.27 ? 'accelerating' : rand() < 0.58 ? 'steady' : 'repositioning';
      const impactStyle = rand() < 0.33 ? 'spiky' : rand() < 0.7 ? 'balanced' : 'specialist';
      const commentTone = rand() < 0.25 ? 'stretching into broader leadership situations' : rand() < 0.6 ? 'delivering dependable impact in core areas' : 'showing sharper differentiation in standout strengths';
      emp.tenureYears = tenure;
      emp.profileSeed = profileSeed;
      emp.trajectory = trajectory;
      emp.impactStyle = impactStyle;
      emp.commentTone = commentTone;
    }

    employees.forEach(assignDemoProfile);

    function normalizeFamily(family){ return family in jobFamilySkillCatalog ? family : (family === 'Engineering' ? 'Engineering' : family); }

    function jobSkillBudgetForRating(totalPoints){
      const map = { 8:4, 10:5, 12:6, 15:7, 18:8 };
      return map[totalPoints] || Math.max(4, Math.round(totalPoints * 0.5));
    }

    function assignCompProfile(emp){
      const familyBands = {
        'Strategy':[85000,110000,135000,165000,195000],
        'Product':[90000,120000,145000,175000,210000],
        'Sales':[80000,105000,130000,155000,190000],
        'Engineering':[95000,125000,150000,185000,225000],
        'Client Services':[75000,95000,115000,140000,170000],
        'Finance':[80000,105000,130000,160000,190000],
        'Operations':[78000,100000,125000,150000,180000],
        'People':[78000,100000,122000,148000,178000],
        'Marketing':[78000,102000,128000,155000,188000],
        'Design':[82000,108000,134000,162000,194000],
        'Data':[95000,128000,155000,190000,230000],
      };
      let level = 2;
      if(emp.role === 'LEADER') level = 5;
      else if(emp.role === 'MANAGER') level = 4;
      else if(/Staff|Lead|Principal/.test(emp.title)) level = 4;
      else if(/Senior/.test(emp.title)) level = 3;
      else if(/Associate|Representative|Analyst|Specialist/.test(emp.title)) level = 1;
      const arr = familyBands[emp.jobFamily] || familyBands['Operations'];
      const midpoint = arr[Math.min(level-1, arr.length-1)];
      const min = Math.round(midpoint * 0.85);
      const max = Math.round(midpoint * 1.15);
      const trajectoryBias = emp.trajectory === 'accelerating' ? 0.96 : emp.trajectory === 'repositioning' ? 1.03 : 1.0;
      const tenureBias = emp.tenureYears > 6 ? 1.04 : emp.tenureYears < 1.5 ? 0.93 : 1.0;
      const jitter = 0.94 + rand()*0.18;
      const base = clampInt(midpoint * trajectoryBias * tenureBias * jitter, min, max);
      emp.level = `L${level+2}`;
      emp.comp = {
        baseSalary: base,
        payBandMin: min,
        payBandMid: midpoint,
        payBandMax: max,
        bonusPct: emp.role === 'LEADER' ? 20 : emp.role === 'MANAGER' ? 15 : (emp.jobFamily === 'Sales' ? 18 : 10)
      };
    }

    employees.forEach(assignCompProfile);

    // Users / personas for switching views in the demo
    const users = {
      currentUserId: 'u_m1', // manager with 5 direct reports
      personas: [
        { id: 'u_m1', label: 'Manager (5 reports)' },
        { id: 'u_m3', label: 'Manager (9 reports)' },
        { id: 'u_dir', label: 'Director (org view)' },
        { id: 'u_hr', label: 'HR (company view)' },
      ],
      employees
    };

    // --- Skill weights by job family (so heatmaps and archetypes look realistic) ---
    const W = {
      'Strategy':        { analytical:3.7, execution:2.1, influence:2.2, improvement:1.7, leadership:1.5, collaboration:1.4, customer:0.8, adaptability:1.0 },
      'Product':         { customer:3.0, influence:2.4, execution:2.0, improvement:2.2, analytical:1.7, leadership:1.5, collaboration:1.4, adaptability:1.2 },
      'Sales':           { customer:3.8, influence:3.1, execution:2.0, collaboration:1.8, leadership:1.4, adaptability:1.5, analytical:0.7, improvement:0.8 },
      'Engineering':     { analytical:3.2, execution:2.8, improvement:2.6, adaptability:1.8, collaboration:1.4, leadership:1.1, influence:0.7, customer:0.6 },
      'Client Services': { customer:3.6, collaboration:2.9, influence:2.2, execution:2.0, adaptability:1.8, leadership:1.3, analytical:0.9, improvement:1.1 },
      'Finance':         { analytical:3.4, execution:2.8, leadership:1.6, collaboration:1.4, improvement:1.4, influence:1.0, customer:0.6, adaptability:0.8 },
      'Operations':      { execution:3.3, analytical:2.4, improvement:2.0, collaboration:1.7, leadership:1.5, adaptability:1.1, influence:1.0, customer:0.8 },
      'People':          { collaboration:3.0, leadership:2.5, influence:2.2, adaptability:1.8, execution:1.6, customer:1.1, analytical:0.8, improvement:1.1 },
      'Marketing':       { influence:3.0, customer:2.7, improvement:2.1, collaboration:1.7, execution:1.5, analytical:1.0, adaptability:1.3, leadership:1.0 },
      'Design':          { customer:2.9, influence:2.4, collaboration:2.1, improvement:2.3, adaptability:1.7, execution:1.1, analytical:0.9, leadership:0.9 },
      'Data':            { analytical:3.7, execution:2.5, improvement:2.3, adaptability:1.7, influence:1.1, collaboration:1.2, leadership:1.0, customer:0.7 },
    };

    function weightedSkillsFor(jobFamily, emp){
      const base = Object.assign({}, W[jobFamily] || W['Strategy']);
      const bias = (emp && emp.profileSeed && PROFILE_BIASES[emp.profileSeed]) ? PROFILE_BIASES[emp.profileSeed] : null;
      if(bias){
        Object.keys(bias).forEach(k => { base[k] = (base[k] || 1) + bias[k]; });
      }
      if(emp){
        if(emp.tenureYears >= 5){
          base.leadership += 0.45;
          base.influence += 0.25;
        }
        if(emp.tenureYears <= 1.5){
          base.adaptability += 0.35;
          base.leadership -= 0.2;
        }
        if(emp.impactStyle === 'spiky'){
          const top = Object.entries(base).sort((a,b)=>b[1]-a[1]).slice(0,2);
          top.forEach(([k]) => { base[k] += 0.55; });
        }else if(emp.impactStyle === 'balanced'){
          Object.keys(base).forEach(k => { base[k] += 0.08; });
        }else if(emp.impactStyle === 'specialist'){
          const top = Object.entries(base).sort((a,b)=>b[1]-a[1])[0];
          if(top) base[top[0]] += 0.9;
        }
      }
      return attributes.map(a => ({ id: a.id, w: Math.max(0.2, base[a.id] || 1.0) }));
    }

    function pickDistinctSkills(jobFamily, k, emp){
      const items = weightedSkillsFor(jobFamily, emp).slice();
      const picked = [];
      while(picked.length < k && items.length){
        const id = weightedPick(items);
        picked.push(id);
        const idx = items.findIndex(x => x.id === id);
        if(idx >= 0) items.splice(idx, 1);
      }
      return picked;
    }

    function genRating(jobFamily){
      const base = [
        { id:'r2', w: 0.12 },
        { id:'r3', w: 0.48 },
        { id:'r4', w: 0.31 },
        { id:'r5', w: 0.09 },
      ];
      if(jobFamily === 'Sales'){ base[2].w += 0.06; base[1].w -= 0.04; }
      if(jobFamily === 'Engineering' || jobFamily === 'Data'){ base[2].w += 0.02; base[1].w -= 0.02; }
      if(jobFamily === 'People' || jobFamily === 'Operations'){ base[1].w += 0.03; base[0].w -= 0.02; base[3].w -= 0.01; }
      if(jobFamily === 'Client Services'){ base[2].w += 0.03; base[1].w -= 0.02; }
      if(jobFamily === 'Finance'){ base[1].w += 0.04; base[2].w -= 0.03; }
      return weightedPick(base);
    }


    function genAllocation(totalPts, ratingLevelId, emp){
      const rOrder = (ratingLevels.find(r => r.id === ratingLevelId)?.order) || 3;

      // Choose how many strengths are non-zero (<=5).
      let k = (rOrder <= 1) ? 2 : (rOrder === 2 ? 3 : (rOrder === 3 ? 4 : 5));
      // Small variation for realism
      if(rOrder >= 4 && rand() < 0.20) k = 4;
      if(rOrder === 3 && rand() < 0.22) k = 3;
      if(rOrder === 2 && rand() < 0.18) k = 2;
      k = clampInt(k, 1, constraints.maxStrengthsNonZero);

      const picked = pickDistinctSkills(emp.jobFamily, k, emp);
      const alloc = emptyAlloc();

      let remaining = totalPts;
      let fiveCount = 0;

      // Helper to set a value (and adjust remaining)
      function setPts(attrId, pts){
        pts = clampInt(pts, 0, constraints.maxPointsPerSkill);
        const cur = alloc[attrId] || 0;
        alloc[attrId] = pts;
        remaining += cur;
        remaining -= pts;
        if(pts === 5) fiveCount += 1;
      }

      // Required 4+ counts by rating tier
      const need4 = (rOrder >= 4) ? constraints.exceedsPlusMinFourCount : (rOrder >= 3 ? constraints.meetsPlusMinFourCount : 0);

      // Decide initial top strengths
      const top = picked[0];
      const second = picked[1] || picked[0];

      // Assign top strength (often 5 for higher tiers)
      let topPts = 4;
      if(rOrder >= 4 && rand() < 0.70) topPts = 5;
      if(rOrder === 3 && rand() < 0.35) topPts = 5;
      if(rOrder <= 2 && rand() < 0.20) topPts = 4;
      setPts(top, Math.min(topPts, totalPts));

      // Assign second strength to satisfy need4 if applicable
      if(need4 >= 2 && remaining >= 4){
        let secPts = 4;
        // Occasionally make second a 5, but enforce max 2 fives
        if(rOrder >= 5 && rand() < 0.45 && fiveCount < constraints.maxFiveCount && remaining >= 5){
          secPts = 5;
        }
        setPts(second, secPts);
      }else if(need4 >= 1){
        // Ensure at least one 4+ exists; already ensured via top
        // but if top got set lower due to totalPts, bump if possible
        if((alloc[top]||0) < 4 && totalPts >= 4){
          setPts(top, 4);
        }
      }

      // Distribute remaining points across picked skills (favor earlier ones)
      // while respecting max 5 per skill and max 2 fives total.
      function canInc(attrId){
        const cur = alloc[attrId] || 0;
        if(cur >= constraints.maxPointsPerSkill) return false;
        if(cur === 4 && fiveCount >= constraints.maxFiveCount) return false; // would create a new 5
        return true;
      }

      let safety = 200;
      while(remaining > 0 && safety-- > 0){
        let progressed = false;
        for(const id of picked){
          if(remaining <= 0) break;
          if(!canInc(id)) continue;
          const before = alloc[id] || 0;
          alloc[id] = before + 1;
          if(alloc[id] === 5) fiveCount += 1;
          remaining -= 1;
          progressed = true;
        }
        if(!progressed){
          // If we can't allocate due to 5 limits, relax by not making additional 5s.
          // Reduce a 5 to 4 if possible and reallocate.
          const fives = picked.filter(id => alloc[id] === 5);
          if(fives.length > 0 && remaining > 0){
            alloc[fives[fives.length-1]] = 4;
            fiveCount -= 1;
            remaining += 1;
          }else{
            break;
          }
        }
      }

      // Final sanity: if remaining not zero, push into any non-5 slot (rare)
      if(remaining !== 0){
        for(const id of picked){
          while(remaining > 0 && alloc[id] < 5 && !(alloc[id]===4 && fiveCount>=2)){
            alloc[id] += 1;
            if(alloc[id]===5) fiveCount += 1;
            remaining -= 1;
          }
        }
      }

      // Ensure max 2 fives (if somehow exceeded, downgrade extras)
      if(countEqualLocal(alloc, 5) > constraints.maxFiveCount){
        const ids = picked.filter(id => alloc[id] === 5);
        while(ids.length > constraints.maxFiveCount){
          const id = ids.pop();
          alloc[id] = 4;
        }
      }

      return alloc;
    }

    function evidenceTemplate(attrId, jobFamily, empName){
      const short = empName.split(' ')[0];
      const templates = {
        analytical: [
          `Built a clear analysis to unblock a decision.`,
          `Synthesized messy inputs into a crisp recommendation.`,
          `Improved the quality of decisions with data and structure.`
        ],
        execution: [
          `Delivered a key milestone on time with high quality.`,
          `Improved predictability through clear planning and ownership.`,
          `Reduced risk by surfacing issues early and following through.`
        ],
        influence: [
          `Aligned stakeholders and drove a decision forward.`,
          `Communicated tradeoffs clearly to speed execution.`,
          `Influenced outcomes without authority through crisp storytelling.`
        ],
        collaboration: [
          `Unblocked cross-team dependencies and reduced friction.`,
          `Improved team effectiveness through proactive coordination.`,
          `Handled conflict constructively to reach the right outcome.`
        ],
        customer: [
          `Improved customer outcomes based on feedback and insight.`,
          `Turned stakeholder needs into shipped, measurable value.`,
          `Built trust through responsiveness and strong service.`
        ],
        adaptability: [
          `Adapted quickly to changing requirements and constraints.`,
          `Learned a new approach/tool and applied it effectively.`,
          `Stayed effective under uncertainty and change.`
        ],
        improvement: [
          `Simplified a process and reduced cycle time.`,
          `Introduced an improvement that raised quality or reduced cost.`,
          `Found a better method and helped the team adopt it.`
        ],
        leadership: [
          `Made a tough call with clear rationale and ownership.`,
          `Raised the bar by coaching and setting direction.`,
          `Balanced speed, quality, and risk appropriately.`
        ]
      };
      const line = pick(templates[attrId] || ['Delivered strong impact.']);
      const situation = `${jobFamily}: ${short} tackled a high-priority initiative with multiple stakeholders.`;
      const actions = `${line} Coordinated inputs, clarified tradeoffs, and kept momentum.`;
      const impact = `Created visible impact for the team and stakeholders (speed, quality, and clarity improved).`;
      return { situation, actions, impact };
    }

    // --- Reviews ---
    function genJobSkillAllocation(jobFamily, totalPoints, emp){
      const catalog = jobFamilySkillCatalog[normalizeFamily(jobFamily)] || [];
      const budget = jobSkillBudgetForRating(totalPoints);
      const maxPer = constraints.jobMaxPointsPerSkill;
      const maxNonZero = constraints.jobMaxStrengthsNonZero;
      const alloc = Object.fromEntries(catalog.map(s => [s.id, 0]));
      const preferredOrder = [0,1,2,3,4].sort((a,b)=>{
        const biasA = (emp.impactStyle === 'specialist' ? (a===0?2:0) : emp.impactStyle === 'spiky' ? (a<2?1.2:0) : 0) + rand()*0.3;
        const biasB = (emp.impactStyle === 'specialist' ? (b===0?2:0) : emp.impactStyle === 'spiky' ? (b<2?1.2:0) : 0) + rand()*0.3;
        return biasB - biasA;
      });
      let remaining = budget;
      let used = 0;
      for(const idx of preferredOrder){
        if(remaining <= 0 || used >= maxNonZero) break;
        const give = Math.min(maxPer, used === 0 ? 3 : (used === 1 ? 2 : 1), remaining);
        if(give > 0){
          alloc[catalog[idx].id] = give;
          remaining -= give;
          used += 1;
        }
      }
      const ids = preferredOrder.map(i => catalog[i].id);
      while(remaining > 0){
        const candidate = ids.find(id => alloc[id] < maxPer) || ids[0];
        if(!candidate) break;
        alloc[candidate] += 1;
        remaining -= 1;
      }
      return { budget, alloc };
    }

    function jobTopSkillKeys(alloc){
      return Object.entries(alloc||{}).map(([id, pts]) => ({id, pts:Number(pts)||0})).filter(x => x.pts > 0).sort((a,b)=> b.pts - a.pts).slice(0,3).map(x => x.id);
    }

    const reviews = {};
    employees.forEach(emp => {
      const curRatingId = genRating(emp.jobFamily);
      const curRating = ratingLevels.find(r => r.id === curRatingId) || ratingLevels[2];
      const curAlloc = genAllocation(curRating.points, curRatingId, emp);
      const curJob = genJobSkillAllocation(emp.jobFamily, curRating.points, emp);

      const prevRatingId = genRating(emp.jobFamily);
      const prevRating = ratingLevels.find(r => r.id === prevRatingId) || ratingLevels[2];
      const prevAlloc = genAllocation(prevRating.points, prevRatingId, emp);
      const prevJob = genJobSkillAllocation(emp.jobFamily, prevRating.points, emp);

      const prev = {
        cycleId: cycles.previous.id,
        cycleName: cycles.previous.name,
        ratingLevelId: prevRatingId,
        totalPoints: prevRating.points,
        allocations: prevAlloc,
        jobTotalPoints: prevJob.budget,
        jobAllocations: prevJob.alloc,
        submittedAt: '2026-01-07T13:00:00.000Z'
      };

      const reviewerId = emp.managerId || u_hr.id;

      const requiredAttrs = (function(){
        const entries = Object.entries(curAlloc).map(([id, pts]) => ({id, pts: Number(pts)||0}))
          .filter(x => x.pts > 0).sort((a,b)=>b.pts - a.pts);
        if(!entries.length) return [];
        const cutoffIdx = Math.min(constraints.evidenceRequiredTopN - 1, entries.length - 1);
        const cutoffPts = entries[cutoffIdx].pts;
        return entries.filter(e => e.pts >= cutoffPts).map(e => e.id);
      })();

      const evidence = [];
      requiredAttrs.forEach(attrId => {
        const t = evidenceTemplate(attrId, emp.jobFamily, emp.name);
        evidence.push({
          id: uniqueId('ev'),
          attributeId: attrId,
          title: `${attrNameLocal(attrId)} example`,
          situation: t.situation,
          actions: t.actions,
          impact: t.impact,
          links: '',
          createdAt: nowIso()
        });
      });

      const gf = [];
      const pickedGf = pickDistinctSkills(emp.jobFamily, 4, emp).filter(id => !requiredAttrs.includes(id));
      gf.push({ attributeId: pickedGf[0] || 'adaptability', label: attrNameLocal(pickedGf[0] || 'adaptability'), notes: '' });
      if(rand() < 0.35){
        const id2 = pickedGf[1];
        if(id2) gf.push({ attributeId: id2, label: attrNameLocal(id2), notes: '' });
      }

      const familyTopNames = jobTopSkillKeys(curJob.alloc).map(id => (jobFamilySkillCatalog[normalizeFamily(emp.jobFamily)]||[]).find(s => s.id === id)?.name || id);

      reviews[emp.id] = {
        id: 'rev_' + emp.id,
        revieweeId: emp.id,
        reviewerId,
        status: 'SUBMITTED',
        ratingLevelId: curRatingId,
        totalPoints: curRating.points,
        allocations: curAlloc,
        jobTotalPoints: curJob.budget,
        jobAllocations: curJob.alloc,
        evidence,
        growthFocus: gf.slice(0, constraints.growthFocusMax),
        supportNeeded: emp.trajectory === 'accelerating' ? 'Broader scope, executive exposure, and stretch projects.' : emp.trajectory === 'repositioning' ? 'Sharper priority setting and targeted coaching in emerging areas.' : 'Consistent sponsorship and project ownership to compound strengths.',
        managerSummary: `${emp.name.split(' ')[0]} is ${emp.commentTone}, with the clearest universal signal in ${requiredAttrs.slice(0,2).map(attrNameLocal).join(' and ')} and role-specific signal in ${familyTopNames.slice(0,2).join(' and ')}.`,
        submittedAt: nowIso(),
        calibration: { requests: [] },
        previous: prev
      };
    });

    // --- Internal Mobility: dummy roles (postings) ---
    function makeJob({ title, jobFamily, level, location, topSkills, summary }){
      const familySkills = (jobFamilySkillCatalog[normalizeFamily(jobFamily)] || []).slice(0,3).map(s => s.id);
      return {
        id: uniqueId('job'),
        title,
        jobFamily,
        team: jobFamily,
        level,
        location,
        hiringManagerId: pick(managers).id,
        topSkills: topSkills.slice(0, constraints.maxStrengthsNonZero),
        familySkills,
        summary: summary || 'Role focused on measurable outcomes and cross-functional delivery.',
        description: `
<b>About the role</b><br/>
You will own outcomes in ${jobFamily} by driving execution, stakeholder alignment, and measurable impact.<br/><br/>
<b>What you’ll do</b><br/>
• Deliver high-impact work with clear priorities and accountability<br/>
• Collaborate across teams and communicate tradeoffs clearly<br/>
• Improve systems and processes where needed<br/><br/>
<b>What we’re looking for</b><br/>
Demonstrated universal strengths in: ${topSkills.map(attrNameLocal).join(', ')}.<br/>
Role-specific signals in: ${(jobFamilySkillCatalog[normalizeFamily(jobFamily)] || []).slice(0,3).map(s => s.name).join(', ')}.
        `.trim(),
        postedAt: nowIso()
      };
    }

    const mobility = {
      jobs: [
        makeJob({ title:'Senior Product Manager — Growth', jobFamily:'Product', level:'L5', location:'NYC / Remote', topSkills:['customer','influence','execution','improvement'], summary:'Own growth experiments and conversion improvements.' }),
        makeJob({ title:'Strategy Associate — New Markets', jobFamily:'Strategy', level:'L4', location:'NYC', topSkills:['analytical','influence','execution'], summary:'Develop market entry recommendations and business cases.' }),
        makeJob({ title:'Account Executive — Enterprise', jobFamily:'Sales', level:'L4', location:'Remote (US)', topSkills:['customer','influence','execution','collaboration'], summary:'Drive enterprise pipeline and close strategic deals.' }),
        makeJob({ title:'Engineering Tech Lead — Platform', jobFamily:'Engineering', level:'L6', location:'Remote', topSkills:['execution','analytical','leadership','improvement'], summary:'Lead platform reliability and developer productivity.' }),
        makeJob({ title:'Customer Success Manager — Strategic', jobFamily:'Client Services', level:'L4', location:'NYC', topSkills:['customer','collaboration','influence','adaptability'], summary:'Grow strategic accounts and improve retention.' }),
        makeJob({ title:'Program Manager — Operations', jobFamily:'Operations', level:'L4', location:'NYC', topSkills:['execution','improvement','collaboration','leadership'], summary:'Run cross-team programs and operating cadence.' }),
        makeJob({ title:'FP&A Analyst', jobFamily:'Finance', level:'L3', location:'NYC', topSkills:['analytical','execution','influence'], summary:'Drive forecasting, reporting, and decision support.' }),
        makeJob({ title:'People Partner — Talent Programs', jobFamily:'People', level:'L4', location:'NYC', topSkills:['collaboration','leadership','influence','adaptability'], summary:'Build scalable programs for performance and growth.' }),
        makeJob({ title:'Product Marketing Manager', jobFamily:'Marketing', level:'L4', location:'Remote', topSkills:['influence','customer','execution','analytical'], summary:'Position products and enable go-to-market.' }),
        makeJob({ title:'Sales Operations Analyst', jobFamily:'Operations', level:'L3', location:'Remote', topSkills:['analytical','execution','improvement'], summary:'Improve sales processes and reporting.' }),
        makeJob({ title:'Solutions Consultant', jobFamily:'Sales', level:'L4', location:'Remote', topSkills:['customer','influence','analytical','collaboration'], summary:'Translate customer needs into solution designs.' }),
        makeJob({ title:'Data Engineer', jobFamily:'Engineering', level:'L4', location:'Remote', topSkills:['analytical','execution','improvement'], summary:'Build data pipelines and improve quality.' }),
        makeJob({ title:'Implementation Specialist', jobFamily:'Client Services', level:'L3', location:'NYC', topSkills:['execution','customer','collaboration','adaptability'], summary:'Deliver implementations and onboarding.' }),
        makeJob({ title:'Operations Associate — Process Excellence', jobFamily:'Operations', level:'L3', location:'NYC', topSkills:['improvement','execution','collaboration'], summary:'Simplify processes and reduce cycle time.' }),
        makeJob({ title:'Senior Analyst — Competitive Intelligence', jobFamily:'Strategy', level:'L4', location:'Remote', topSkills:['analytical','customer','influence'], summary:'Synthesize market insights into action.' }),
        makeJob({ title:'UX Designer', jobFamily:'Product', level:'L3', location:'NYC / Remote', topSkills:['customer','influence','collaboration'], summary:'Design intuitive experiences and research users.' }),
        makeJob({ title:'Engineering Manager — Product', jobFamily:'Engineering', level:'L6', location:'Remote', topSkills:['leadership','execution','collaboration','improvement'], summary:'Lead a product engineering team.' }),
        makeJob({ title:'Demand Generation Specialist', jobFamily:'Marketing', level:'L3', location:'Remote', topSkills:['execution','improvement','analytical'], summary:'Own pipeline-driving campaigns.' }),
        makeJob({ title:'Client Ops Analyst', jobFamily:'Client Services', level:'L3', location:'NYC', topSkills:['execution','analytical','collaboration'], summary:'Improve client operations and reporting.' }),
        makeJob({ title:'Recruiter — Technical', jobFamily:'People', level:'L3', location:'Remote', topSkills:['collaboration','influence','execution'], summary:'Scale technical hiring with strong partner support.' }),
        makeJob({ title:'Design Systems Designer', jobFamily:'Design', level:'L4', location:'Remote', topSkills:['customer','collaboration','improvement'], summary:'Scale the design system and improve usability consistency.' }),
        makeJob({ title:'Brand Designer', jobFamily:'Design', level:'L3', location:'NYC / Remote', topSkills:['influence','customer','collaboration'], summary:'Shape brand experiences across campaigns and launches.' }),
        makeJob({ title:'Analytics Engineer', jobFamily:'Data', level:'L4', location:'Remote', topSkills:['analytical','execution','improvement'], summary:'Transform data into reliable, decision-ready products.' }),
        makeJob({ title:'Data Science Manager', jobFamily:'Data', level:'L6', location:'Remote', topSkills:['analytical','leadership','influence','adaptability'], summary:'Lead experimentation and predictive analytics initiatives.' }),
      ]
    };

    return { version: 7, cycles, ratingLevels, constraints, attributes, jobFamilySkillCatalog, users, reviews, mobility };
  }

  function loadState(){
    try{
      const raw = localStorage.getItem(STORAGE_KEY);
      if(!raw) return seedState();
      const parsed = JSON.parse(raw);
      if(!parsed || parsed.version !== 7) return seedState();
      return parsed;
    }catch(e){
      console.warn('Failed to load state, using seed.', e);
      return seedState();
    }
  }

  function saveState(){
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  let state = loadState();

  // ---------- Helpers ----------
  const $ = (sel, root=document) => root.querySelector(sel);
  const $$ = (sel, root=document) => Array.from(root.querySelectorAll(sel));

  function formatDate(iso){
    if(!iso) return '—';
    const d = new Date(iso);
    if(Number.isNaN(d.getTime())) return '—';
    return d.toLocaleString(undefined, { year:'numeric', month:'short', day:'2-digit' });
  }

  function showToast(msg){
    const toast = $('#toast');
    toast.textContent = msg;
    toast.hidden = false;
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => { toast.hidden = true; }, 2600);
  }

  function openModal({ title, bodyHtml, footerHtml }){
    $('#modalTitle').textContent = title || 'Modal';
    $('#modalBody').innerHTML = bodyHtml || '';
    $('#modalFooter').innerHTML = footerHtml || '';
    $('#modal').hidden = false;
  }
  function closeModal(){
    $('#modal').hidden = true;
  }

  // Modal close wiring
  bind('#modalBackdrop','click', closeModal);
  bind('#modalClose','click', closeModal);
  document.addEventListener('keydown', (e) => {
    if(e.key === 'Escape' && !$('#modal').hidden) closeModal();
  });

  function setActiveNav(route){
    $$('.nav__item').forEach(a => a.classList.toggle('active', a.dataset.route === route));
  }

  function getEmployee(empId){
    return state.users.employees.find(e => e.id === empId);
  }

  function getCurrentUser(){
    return getEmployee(state.users.currentUserId) || state.users.employees[0];
  }

  function canViewCompany(){
    const u = getCurrentUser();
    return u && (u.role === 'HR');
  }

  function directReportsOf(userId){
    return state.users.employees.filter(e => e.managerId === userId);
  }

  function orgReportsOf(userId){
    // Returns all descendants under userId (direct + indirect), excluding the user themselves.
    const out = [];
    const seen = new Set();
    const q = directReportsOf(userId).slice();
    while(q.length){
      const cur = q.shift();
      if(!cur || seen.has(cur.id)) continue;
      seen.add(cur.id);
      out.push(cur);
      directReportsOf(cur.id).forEach(x => q.push(x));
    }
    return out;
  }

  function defaultScopeForUser(){
    const u = getCurrentUser();
    if(!u) return 'DIRECT';
    if(u.role === 'LEADER' || u.role === 'HR') return 'ORG';
    return 'DIRECT';
  }

  function visibleEmployeesForScope(scope){
    const u = getCurrentUser();
    if(!u) return [];
    if(u.role === 'HR') return state.users.employees.slice(); // company view
    if(scope === 'ORG') return orgReportsOf(u.id);
    return directReportsOf(u.id);
  }

  function hasIndirectReports(userId){
    const directs = directReportsOf(userId);
    return directs.some(d => directReportsOf(d.id).length > 0);
  }

  function getReview(empId){
    return state.reviews[empId];
  }

  function getRatingLevel(id){
    return state.ratingLevels.find(r => r.id === id);
  }

  function ratingOrder(id){
    const r = getRatingLevel(id);
    return r ? (r.order || 0) : 0;
  }

  function totalAllocated(allocations){
    return Object.values(allocations || {}).reduce((a,b)=>a+(Number(b)||0),0);
  }

  function nonzeroAttrs(allocations){
    return Object.entries(allocations || {}).filter(([,v]) => (Number(v)||0) > 0);
  }

  function nonzeroCount(allocations){
    return nonzeroAttrs(allocations).length;
  }

  function countAtLeast(allocations, threshold){
    return Object.values(allocations || {}).filter(v => (Number(v)||0) >= threshold).length;
  }

  function countEqual(allocations, value){
    return Object.values(allocations || {}).filter(v => (Number(v)||0) === value).length;
  }

  function topAttributesByPoints(allocations){
    const entries = Object.entries(allocations || {})
      .map(([attrId, pts]) => ({ attrId, pts: Number(pts)||0 }))
      .sort((a,b)=> b.pts - a.pts);

    const topN = state.constraints.evidenceRequiredTopN;
    if(topN <= 0) return [];

    const filtered = entries.filter(e => e.pts > 0);
    if(filtered.length === 0) return [];

    const cutoffIndex = Math.min(topN-1, filtered.length-1);
    const cutoffPts = filtered[cutoffIndex].pts;
    return filtered.filter(e => e.pts >= cutoffPts && e.pts > 0).map(e => e.attrId);
  }

  function attrName(attrId){
    const a = state.attributes.find(x => x.id === attrId);
    return a ? a.name : attrId;
  }

  function escapeHtml(s){
    return String(s ?? '')
      .replaceAll('&','&amp;')
      .replaceAll('<','&lt;')
      .replaceAll('>','&gt;')
      .replaceAll('"','&quot;')
      .replaceAll("'","&#039;");
  }

  function statusBadge(status){
    const map = {
      DRAFT: ['Draft', 'badge'],
      SUBMITTED: ['Submitted', 'badge badge--ok'],
      REVISION_REQUIRED: ['Revision required', 'badge badge--warn'],
      APPROVED: ['Approved', 'badge badge--ok'],
      RELEASED: ['Released', 'badge badge--ok'],
      ACKNOWLEDGED: ['Acknowledged', 'badge badge--ok'],
    };
    const [label, cls] = map[status] || [status, 'badge'];
    return `<span class="${cls}">${escapeHtml(label)}</span>`;
  }

  function skillColor(attrId){
    const map = {
      analytical: '#2563eb',
      execution: '#0f766e',
      influence: '#7c3aed',
      collaboration: '#0891b2',
      customer: '#ea580c',
      adaptability: '#16a34a',
      improvement: '#d97706',
      leadership: '#be123c'
    };
    return map[attrId] || '#64748b';
  }

  function download(filename, content, mime='text/plain'){
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      URL.revokeObjectURL(url);
      a.remove();
    }, 0);
  }

  // ---------- Validation ----------
  function validateReview(rev){
    const issues = [];

    const totalPts = Number(rev.totalPoints)||0;
    const alloc = rev.allocations || {};
    const allocated = totalAllocated(alloc);

    const maxNonZero = state.constraints.maxStrengthsNonZero;
    const maxPerSkill = state.constraints.maxPointsPerSkill;
    const maxFiveCount = state.constraints.maxFiveCount;

    // Allocation sum
    if(allocated !== totalPts){
      issues.push({ level: 'danger', msg: `Allocate exactly ${totalPts} points (currently ${allocated}).` });
    }

    // Max non-zero skills
    const nz = nonzeroCount(alloc);
    if(nz > maxNonZero){
      issues.push({ level: 'danger', msg: `Select at most ${maxNonZero} strengths (currently ${nz}).` });
    }

    // Max per skill
    for(const [attrId, ptsRaw] of Object.entries(alloc)){
      const pts = Number(ptsRaw)||0;
      if(pts < 0) issues.push({ level: 'danger', msg: 'Negative points are not allowed.' });
      if(pts > maxPerSkill){
        issues.push({ level: 'danger', msg: `Max ${maxPerSkill} points per skill (exceeded on "${attrName(attrId)}").` });
      }
    }

    // Max count at 5
    const fives = countEqual(alloc, 5);
    if(fives > maxFiveCount){
      issues.push({ level: 'danger', msg: `At most ${maxFiveCount} skills may be a 5 (currently ${fives}).` });
    }

    // Meets+/Exceeds+ minimum 4+ count
    const rOrder = ratingOrder(rev.ratingLevelId);
    const atLeast4 = countAtLeast(alloc, 4);

    if(rOrder >= 3 && atLeast4 < state.constraints.meetsPlusMinFourCount){
      issues.push({ level: 'danger', msg: `For Meets+ ratings, assign at least ${state.constraints.meetsPlusMinFourCount} skill(s) at 4+.` });
    }
    if(rOrder >= 4 && atLeast4 < state.constraints.exceedsPlusMinFourCount){
      issues.push({ level: 'danger', msg: `For Exceeds+ ratings, assign at least ${state.constraints.exceedsPlusMinFourCount} skill(s) at 4+.` });
    }

    // Evidence for top strengths
    const requiredAttrs = topAttributesByPoints(alloc);
    const byAttrCount = {};
    (rev.evidence||[]).forEach(ev => {
      byAttrCount[ev.attributeId] = (byAttrCount[ev.attributeId]||0) + 1;
    });

    requiredAttrs.forEach(attrId => {
      const have = byAttrCount[attrId] || 0;
      const need = state.constraints.evidenceMinPerAttr;
      if(have < need){
        issues.push({ level: 'danger', msg: `Add at least ${need} evidence item(s) for "${attrName(attrId)}" (top strength).` });
      }
    });

    // Growth focus requirement
    const gf = rev.growthFocus || [];
    if(gf.length < state.constraints.growthFocusMin){
      issues.push({ level: 'danger', msg: `Select at least ${state.constraints.growthFocusMin} growth focus area.` });
    }
    if(gf.length > state.constraints.growthFocusMax){
      issues.push({ level: 'danger', msg: `Limit growth focus to ${state.constraints.growthFocusMax} items.` });
    }

    return issues;
  }

  // ---------- Self tests (seed + critical flows) ----------
  function runSelfTests(){
    try{
      const errs = [];
      const emps = (state.users && state.users.employees) ? state.users.employees : [];
      const nEmp = emps.length;
      if(nEmp !== 50) errs.push(`Expected 50 demo employees, found ${nEmp}.`);

      emps.forEach(e => {
        const rev = getReview(e.id);
        if(!rev){ errs.push(`Missing review for ${e.name} (${e.id})`); return; }
        const issues = validateReview(rev);
        if(issues.length) errs.push(`Validation failed for ${e.name}: ${issues[0].msg}`);
      });

      const mgr5 = getEmployee('u_m1');
      if(mgr5 && directReportsOf(mgr5.id).length !== 5){ errs.push(`Expected u_m1 to have 5 direct reports, found ${directReportsOf(mgr5.id).length}.`); }
      const dir = getEmployee('u_dir');
      if(dir && orgReportsOf(dir.id).length < 45){ errs.push(`Expected director subtree to be large, found ${orgReportsOf(dir.id).length}.`); }

      const jfCounts = {};
      emps.forEach(e => { jfCounts[e.jobFamily] = (jfCounts[e.jobFamily]||0) + 1; });
      const jfWith2Plus = Object.values(jfCounts).filter(v => v >= 2).length;
      if(jfWith2Plus < 8){ errs.push(`Expected at least 8 job families with 2+ employees, found ${jfWith2Plus}.`); }

      const jobs = (state.mobility && state.mobility.jobs) ? state.mobility.jobs : [];
      jobs.forEach(job => {
        const scores = emps.map(e => roleMatchScore(e.id, job)).sort((a,b)=> b-a);
        if((scores[0]||0) < 78) errs.push(`No strong mobility match for ${job.title} (best ${scores[0]||0}%).`);
      });

      emps.forEach(e => {
        if(!Number.isFinite(e.tenureYears || 0)) errs.push(`Missing tenure for ${e.name}.`);
        const arch = computeEmployeeArchetype(e);
        if(!arch || !arch.name) errs.push(`Archetype failed for ${e.name}.`);
      });

      SAMPLE_AI_QUESTIONS.forEach(q => {
        const ans = answerAiQuestion(q);
        if(!ans || !ans.html) errs.push(`AI answer failed for prompt: ${q}`);
      });

      const totalCapital = emps.reduce((s,e)=> s + (getReview(e.id).totalPoints||0), 0);
      const allocatedCapital = emps.reduce((s,e)=> s + totalAllocated(getReview(e.id).allocations||{}), 0);
      if(allocatedCapital <= 0 || allocatedCapital > totalCapital) errs.push(`Capital totals invalid: allocated ${allocatedCapital}, total ${totalCapital}.`);

      if(!String(viewInsights()).includes('Org Insights')) errs.push('Insights view failed to render.');
      if(!String(viewMobility(new URLSearchParams('mode=role'))).includes('Best-fit internal candidates')) errs.push('Mobility role mode failed to render.');
      if(!String(viewArchetypes(new URLSearchParams())).includes('Employee Archetypes')) errs.push('Archetypes view failed to render.');
      if(!String(viewAiLab(new URLSearchParams())).includes('Ask AI')) errs.push('AI view failed to render.');

      if(errs.length){
        console.error('Self tests failed', errs);
        showFatal(new Error('Self-test failed: ' + errs.slice(0,4).join(' | ')));
      }else{
        console.info('Self tests: PASS');
      }
    }catch(e){
      console.error('Self tests crashed', e);
      showFatal(e);
    }
  }

  // ---------- Export CSV ----------
  function exportCsv(){
    const rows = [];
    const header = [
      'cycle_id','cycle_name',
      'review_id','reviewee_id','reviewee_name','team','title',
      'status','rating_label','total_points','allocated_points',
      ...state.attributes.map(a => `attr_${a.id}_points`),
      'top_strengths','growth_focus','submitted_at'
    ];
    rows.push(header);

    state.users.employees.forEach(emp => {
      const rev = getReview(emp.id);
      const rating = getRatingLevel(rev.ratingLevelId);
      const alloc = rev.allocations || {};
      const top = topAttributesByPoints(alloc).map(attrName).join('; ');
      const gf = (rev.growthFocus||[]).map(x => x.label || attrName(x.attributeId)).join('; ');
      const row = [
        state.cycles.current.id,
        state.cycles.current.name,
        rev.id,
        emp.id,
        emp.name,
        emp.team,
        emp.title,
        rev.status,
        rating ? rating.label : '',
        rev.totalPoints || 0,
        totalAllocated(alloc),
        ...state.attributes.map(a => (alloc[a.id] ?? 0)),
        top,
        gf,
        rev.submittedAt || ''
      ];
      rows.push(row);
    });

    const csv = rows.map(r => r.map(cell => {
      const s = String(cell ?? '');
      if(/[,"\n]/.test(s)) return `"${s.replaceAll('"','""')}"`;
      return s;
    }).join(',')).join('\n');

    download('strength-allocation-cycle-export.csv', csv, 'text/csv');
    showToast('Exported CSV.');
  }

  // ---------- Routing ----------
  function parseHash(){
    const raw = (location.hash || '#/my-team').slice(1); // remove '#'
    const qIdx = raw.indexOf('?');
    const pathPart = qIdx >= 0 ? raw.slice(0, qIdx) : raw;
    const queryPart = qIdx >= 0 ? raw.slice(qIdx + 1) : '';
    const path = pathPart.startsWith('/') ? pathPart : '/' + pathPart;
    const seg = path.split('/').filter(Boolean);
    const route = '/' + (seg[0] || 'my-team');
    const param = seg[1] || null;
    const query = new URLSearchParams(queryPart);
    return { route, param, query };
  }


  function setHeader(){
    $('#cycleSubtitle').textContent = `${state.cycles.current.name}`;
    $('#topbarSubtitle').textContent = `${state.cycles.current.startDate} → ${state.cycles.current.endDate}`;

    const u = getCurrentUser();
    const userSel = $('#userSwitch');
    if(userSel){
      // Populate options once per render (cheap for demo) and preserve selection.
      const opts = (state.users.personas || []).map(p => {
        const person = getEmployee(p.id);
        const label = person ? `${person.name} — ${p.label}` : p.label;
        const sel = (p.id === state.users.currentUserId) ? 'selected' : '';
        return `<option value="${p.id}" ${sel}>${escapeHtml(label)}</option>`;
      }).join('');
      userSel.innerHTML = opts;
    }
  }

  function wireUserSwitch(){
    const userSel = $('#userSwitch');
    if(!userSel) return;
    if(userSel.dataset.bound === '1') return;
    userSel.dataset.bound = '1';
    userSel.addEventListener('change', () => {
      const id = userSel.value;
      state.users.currentUserId = id;
      saveState();
      // Default views: leaders start on org scope; managers start on direct scope
      const u = getCurrentUser();
      if(u && (u.role === 'LEADER' || u.role === 'HR')){
        location.hash = '#/my-team?scope=ORG';
      }else{
        location.hash = '#/my-team?scope=DIRECT';
      }
    });
  }


  function render(){
    setHeader();
    wireUserSwitch();
    // Mark successful app boot once the first render completes
    document.documentElement.dataset.appReady = '1';
    window.__APP_BOOT_OK__ = true;
    const { route, param, query } = parseHash();
    setActiveNav(route);

    const content = $('#content');
    if(route === '/my-team'){
      content.innerHTML = viewMyTeam(query);
      wireMyTeam(query);
      return;
    }
    if(route === '/my-reviews'){
      content.innerHTML = viewMyReviews(query);
      wireMyReviews(query);
      return;
    }
    if(route === '/review'){
      content.innerHTML = viewReview(param, query);
      wireReview(param, query);
      return;
    }
    if(route === '/employee'){
      content.innerHTML = viewEmployee(param);
      wireEmployee(param);
      return;
    }
    if(route === '/calibration'){
      content.innerHTML = viewCalibration();
      wireCalibration();
      return;
    }
    if(route === '/insights'){
      content.innerHTML = viewInsights();
      wireInsights();
      return;
    }
    if(route === '/mobility'){
      content.innerHTML = viewMobility(query);
      wireMobility(query);
      return;
    }
    if(route === '/archetypes'){
      content.innerHTML = viewArchetypes(query);
      wireArchetypes(query);
      return;
    }
    if(route === '/ai-lab'){
      content.innerHTML = viewAiLab(query);
      wireAiLab(query);
      return;
    }
    if(route === '/admin'){
      content.innerHTML = viewAdmin();
      wireAdmin();
      return;
    }

    content.innerHTML = notFound();
  }

  function pageHeader(title, subtitle, rightHtml=''){
    return `
      <div class="pagehead">
        <div>
          <h1>${escapeHtml(title)}</h1>
          <p>${subtitle || ''}</p>
        </div>
        <div class="hstack">${rightHtml || ''}</div>
      </div>
    `;
  }

  // ---------- Views ----------
  // ---------- Views ----------
  function viewMyTeam(query){
    const u = getCurrentUser();
    const scope = (query && query.get('scope')) ? query.get('scope') : defaultScopeForUser();

    const canOrg = !!u && (u.role === 'LEADER' || u.role === 'HR' || hasIndirectReports(u.id));
    const directCount = u ? directReportsOf(u.id).length : 0;
    const orgCount = u
      ? (u.role === 'HR' ? state.users.employees.length : orgReportsOf(u.id).length)
      : 0;

    const emps = visibleEmployeesForScope(scope);

    const rows = emps.map(emp => {
      const rev = getReview(emp.id);
      const rating = getRatingLevel(rev.ratingLevelId);
      const alloc = rev.allocations || {};
      const top = topAttributesByPoints(alloc).slice(0,2).map(attrName).join(', ') || '—';
      const mgr = emp.managerId ? (getEmployee(emp.managerId)?.name || '—') : '—';

      return `
        <tr>
          <td>
            <div style="font-weight:900">${escapeHtml(emp.name)}</div>
            <div class="muted small">${escapeHtml(emp.title)} • ${escapeHtml(emp.team)} • ${escapeHtml(emp.jobFamily)}</div>
          </td>
          ${scope === 'ORG' ? `<td class="muted small">${escapeHtml(mgr)}</td>` : ''}
          <td>${statusBadge(rev.status)}</td>
          <td>${escapeHtml(rating ? rating.label : '—')}</td>
          <td><span class="kpiPill"><code>${rev.totalPoints}</code> pts</span></td>
          <td class="muted small">${escapeHtml(top)}</td>
          <td style="text-align:right">
            <div class="hstack" style="justify-content:flex-end">
              <a class="btn btn--primary" href="#/review/${emp.id}?step=1">Open</a>
              <a class="btn" href="#/employee/${emp.id}">Employee view</a>
            </div>
          </td>
        </tr>
      `;
    }).join('');

    const scopeControls = canOrg ? `
      <div class="seg">
        <a class="seg__item ${scope==='DIRECT'?'active':''}" href="#/my-team?scope=DIRECT">Direct reports <span class="seg__count">${directCount}</span></a>
        <a class="seg__item ${scope==='ORG'?'active':''}" href="#/my-team?scope=ORG">Organization <span class="seg__count">${orgCount}</span></a>
      </div>
    ` : '';

    const right = `
      ${scopeControls}
      <span class="badge">Max strengths: <span style="font-family:var(--mono)">${state.constraints.maxStrengthsNonZero}</span></span>
      <span class="badge">Max/skill: <span style="font-family:var(--mono)">${state.constraints.maxPointsPerSkill}</span></span>
    `;

    const subtitle = scope === 'ORG'
      ? 'Organization view: roll up strength profiles across your reporting chain.'
      : 'Direct report view: complete and review packets for your team.';

    return `
      ${pageHeader('My Team', subtitle, right)}
      <div class="card">
        <table class="table">
          <thead>
            <tr>
              <th>Employee</th>
              ${scope === 'ORG' ? '<th>Manager</th>' : ''}
              <th>Status</th>
              <th>Overall rating</th>
              <th>Budget</th>
              <th>Top strengths</th>
              <th></th>
            </tr>
          </thead>
          <tbody>${rows || `<tr><td colspan="${scope==='ORG'?7:6}" class="muted">No employees in this scope.</td></tr>`}</tbody>
        </table>
      </div>

      <div class="card card--flat">
        <div class="help">
          <b>Strength points:</b> allocate points to indicate <b>where impact showed up most</b> this cycle.
          A 0 is not negative — it simply means it wasn’t a distinctive signal this period.
        </div>
      </div>
    `;
  }

  function wireMyTeam(query){
    // Ensure scope is present to avoid ambiguity (and make demos consistent).
    const scope = (query && query.get('scope')) ? query.get('scope') : null;
    if(!scope){
      location.hash = `#/my-team?scope=${defaultScopeForUser()}`;
    }
  }

  function viewMyReviews(query){
    const u = getCurrentUser();
    const scope = (query && query.get('scope')) ? query.get('scope') : defaultScopeForUser();
    const canOrg = !!u && (u.role === 'LEADER' || u.role === 'HR' || hasIndirectReports(u.id));

    let emps = visibleEmployeesForScope(scope);
    if(scope === 'DIRECT' && u){
      emps = emps.filter(e => getReview(e.id).reviewerId === u.id);
    }

    const rows = emps.map(emp => {
      const rev = getReview(emp.id);
      const rating = getRatingLevel(rev.ratingLevelId);
      const issues = validateReview(rev);
      const readiness = issues.length ? `<span class="badge badge--warn">Needs attention</span>` : `<span class="badge badge--ok">Ready</span>`;
      const reviewer = getEmployee(rev.reviewerId)?.name || '—';

      return `
        <tr>
          <td>
            <div style="font-weight:900">${escapeHtml(emp.name)}</div>
            <div class="muted small">${escapeHtml(emp.title)} • ${escapeHtml(emp.team)} • ${escapeHtml(emp.jobFamily)}</div>
          </td>
          ${scope === 'ORG' ? `<td class="muted small">${escapeHtml(reviewer)}</td>` : ''}
          <td>${statusBadge(rev.status)}</td>
          <td>${escapeHtml(rating ? rating.label : '—')}</td>
          <td>${readiness}</td>
          <td style="text-align:right">
            <a class="btn btn--primary" href="#/review/${emp.id}?step=1">Open packet</a>
          </td>
        </tr>
      `;
    }).join('');

    const directCount = u ? directReportsOf(u.id).length : 0;
    const orgCount = u
      ? (u.role === 'HR' ? state.users.employees.length : orgReportsOf(u.id).length)
      : 0;

    const scopeControls = canOrg ? `
      <div class="seg">
        <a class="seg__item ${scope==='DIRECT'?'active':''}" href="#/my-reviews?scope=DIRECT">Assigned <span class="seg__count">${directCount}</span></a>
        <a class="seg__item ${scope==='ORG'?'active':''}" href="#/my-reviews?scope=ORG">Org overview <span class="seg__count">${orgCount}</span></a>
      </div>
    ` : '';

    const subtitle = scope === 'ORG'
      ? 'Org overview of review packets under your scope (useful for leaders and HR).'
      : 'Your assigned review packets (direct reports).';

    return `
      ${pageHeader('My Reviews', subtitle, scopeControls)}
      <div class="card">
        <table class="table">
          <thead>
            <tr>
              <th>Employee</th>
              ${scope === 'ORG' ? '<th>Reviewer</th>' : ''}
              <th>Status</th>
              <th>Overall rating</th>
              <th>Readiness</th>
              <th></th>
            </tr>
          </thead>
          <tbody>${rows || `<tr><td colspan="${scope==='ORG'?6:5}" class="muted">No reviews in this scope.</td></tr>`}</tbody>
        </table>
      </div>
    `;
  }

  function wireMyReviews(query){
    const scope = (query && query.get('scope')) ? query.get('scope') : null;
    if(!scope){
      location.hash = `#/my-reviews?scope=${defaultScopeForUser()}`;
    }
  }

  function viewReview(empId, query){
    const emp = getEmployee(empId);
    if(!emp) return notFound();
    const rev = getReview(empId);
    const rating = getRatingLevel(rev.ratingLevelId);

    const step = clampInt(Number(query.get('step') || '1'), 1, 4);

    const allocated = totalAllocated(rev.allocations);
    const nz = nonzeroCount(rev.allocations);

    const right = `
      ${statusBadge(rev.status)}
      <span class="badge">Budget: <span style="font-family:var(--mono)">${rev.totalPoints}</span></span>
      <span class="badge">Allocated: <span style="font-family:var(--mono)">${allocated}</span></span>
      <span class="badge">Strengths: <span style="font-family:var(--mono)">${nz}</span>/<span style="font-family:var(--mono)">${state.constraints.maxStrengthsNonZero}</span></span>
    `;

    const issues = validateReview(rev);
    const issuesHtml = issues.length ? `
      <div class="card card--flat">
        <div class="vstack">
          <div style="font-weight:900">What’s left to complete</div>
          <div class="muted small">These items must be resolved before submission.</div>
          ${issues.map(i => `<div class="badge badge--danger">${escapeHtml(i.msg)}</div>`).join('')}
        </div>
      </div>
    ` : `
      <div class="card card--flat">
        <span class="badge badge--ok">Ready to submit</span>
      </div>
    `;

    const stepper = `
      <div class="stepper" role="tablist" aria-label="Review steps">
        <div class="step ${step===1?'active':''}" data-step="1" role="tab"><span class="n">1</span> Overall rating</div>
        <div class="step ${step===2?'active':''}" data-step="2" role="tab"><span class="n">2</span> Allocate strengths</div>
        <div class="step ${step===3?'active':''}" data-step="3" role="tab"><span class="n">3</span> Evidence & growth</div>
        <div class="step ${step===4?'active':''}" data-step="4" role="tab"><span class="n">4</span> Preview & submit</div>
      </div>
    `;

    return `
      ${pageHeader(`Review — ${emp.name}`, `${escapeHtml(emp.title)} • ${escapeHtml(emp.team)}`, right)}
      <div class="card">
        <div class="vstack">
          ${stepper}
          <hr class="hr"/>
          ${step === 1 ? step1Rating(rev) : ''}
          ${step === 2 ? step2Allocate(rev) : ''}
          ${step === 3 ? step3Evidence(rev) : ''}
          ${step === 4 ? step4Preview(rev, emp) : ''}
        </div>
      </div>
      ${issuesHtml}
    `;
  }

  function step1Rating(rev){
    const options = state.ratingLevels
      .sort((a,b)=>a.order-b.order)
      .map(r => `<option value="${r.id}" ${rev.ratingLevelId===r.id?'selected':''}>${escapeHtml(r.label)} (${r.points} pts)</option>`)
      .join('');

    const rating = getRatingLevel(rev.ratingLevelId);

    return `
      <div class="grid2">
        <div class="card card--flat">
          <div style="font-weight:900">Overall rating</div>
          <div class="muted small" style="margin-top:6px">Use your existing rating scale — the point system only adds structure for identifying strengths.</div>
          <div style="margin-top:12px">
            <label class="muted small">Rating</label>
            <select id="ratingSelect">${options}</select>
            <div class="muted small" style="margin-top:10px">${escapeHtml(rating ? rating.desc : '')}</div>
          </div>

          <div class="help" style="margin-top:14px">
            Next, you’ll allocate a fixed budget of <b>${rev.totalPoints}</b> points across up to <b>${state.constraints.maxStrengthsNonZero}</b> strengths.
          </div>
        </div>

        <div class="card card--flat">
          <div class="kpis">
            <div class="kpi">
              <div class="kpi__label">Point budget</div>
              <div class="kpi__value" id="kpiPoints">${rev.totalPoints}</div>
              <div class="kpi__sub">Total points to allocate across strengths.</div>
            </div>
            <div class="kpi">
              <div class="kpi__label">Max per skill</div>
              <div class="kpi__value">${state.constraints.maxPointsPerSkill}</div>
              <div class="kpi__sub">Prevents “one bucket does everything.”</div>
            </div>
            <div class="kpi">
              <div class="kpi__label">Max strengths</div>
              <div class="kpi__value">${state.constraints.maxStrengthsNonZero}</div>
              <div class="kpi__sub">Forces prioritization.</div>
            </div>
            <div class="kpi">
              <div class="kpi__label">Standards</div>
              <div class="kpi__value">4+</div>
              <div class="kpi__sub">Meets+ requires ≥1 at 4+. Exceeds+ requires ≥2 at 4+.</div>
            </div>
          </div>

          ${rev.previous ? `
            <div class="callout" style="margin-top:12px">
              <div style="font-weight:900">Prior cycle context</div>
              <div class="muted small" style="margin-top:6px">${escapeHtml(rev.previous.cycleName)} (read-only)</div>
              <div class="hstack" style="margin-top:10px">
                <span class="badge">Rating: ${escapeHtml(getRatingLevel(rev.previous.ratingLevelId)?.label || '—')}</span>
                <span class="badge">Budget: <span style="font-family:var(--mono)">${rev.previous.totalPoints}</span></span>
              </div>
            </div>
          ` : ''}
        </div>
      </div>

      <div class="hstack" style="justify-content:flex-end; margin-top: 12px">
        <button class="btn btn--primary" id="goStep2" type="button">Next: Allocate strengths →</button>
      </div>
    `;
  }

  function priorSummaryCard(prev){
    if(!prev) return '';
    const alloc = prev.allocations || {};
    const total = prev.totalPoints || 0;

    const top = Object.entries(alloc).map(([k,v]) => ({k, v:Number(v)||0}))
      .filter(x => x.v > 0)
      .sort((a,b)=>b.v-a.v)
      .slice(0,3);

    const bars = state.attributes.map(a => {
      const pts = Number(alloc[a.id]||0);
      const pct = total ? Math.round((pts/total)*100) : 0;
      return `
        <div class="bar" style="grid-template-columns: 160px 1fr 40px">
          <div class="bar__label">${escapeHtml(a.name)}</div>
          <div class="bar__track"><div class="bar__fill" style="width:${pct}%"></div></div>
          <div class="bar__val">${pts}</div>
        </div>
      `;
    }).join('');

    return `
      <div class="card card--flat">
        <div style="font-weight:900">Prior cycle profile</div>
        <div class="muted small" style="margin-top:6px">${escapeHtml(prev.cycleName)} (read-only)</div>
        <div class="hstack" style="margin-top:10px">
          <span class="badge">Rating: ${escapeHtml(getRatingLevel(prev.ratingLevelId)?.label || '—')}</span>
          <span class="badge">Budget: <span style="font-family:var(--mono)">${prev.totalPoints}</span></span>
        </div>
        <div class="muted small" style="margin-top:10px">
          Top signals: ${top.length ? top.map(t => `<b>${escapeHtml(attrName(t.k))}</b> (${t.v})`).join(', ') : '—'}
        </div>
        <div class="barchart" style="margin-top:12px">${bars}</div>
        <div class="hstack" style="justify-content:flex-end; margin-top:10px">
          <button class="btn" id="viewPriorDetails" type="button">View details</button>
        </div>
      </div>
    `;
  }

  function step2Allocate(rev){
    const totalPts = rev.totalPoints;
    const allocated = totalAllocated(rev.allocations);
    const remaining = totalPts - allocated;
    const pct = totalPts ? Math.max(0, Math.min(100, Math.round(allocated/totalPts*100))) : 0;

    const maxPerSkill = state.constraints.maxPointsPerSkill;
    const maxStrengths = state.constraints.maxStrengthsNonZero;

    const rows = state.attributes.map(a => {
      const pts = Number(rev.allocations[a.id]||0);
      const atMax = pts >= maxPerSkill;

      // Disable "+" if it would violate max strengths (when adding from 0) or max fives
      const nz = nonzeroCount(rev.allocations);
      const fives = countEqual(rev.allocations, 5);
      const wouldBecomeNonZero = (pts === 0);
      const wouldBecomeFive = (pts === 4);

      const plusDisabled = (
        atMax ||
        (wouldBecomeNonZero && nz >= maxStrengths) ||
        (wouldBecomeFive && fives >= state.constraints.maxFiveCount)
      );

      return `
        <div class="allocRow" data-attr="${a.id}">
          <div>
            <div class="allocRow__name">
              ${escapeHtml(a.name)}
              <button class="iconbtn infoBtn" title="View definition and examples" data-attr="${a.id}" type="button">i</button>
            </div>
            <div class="muted small">${escapeHtml(a.desc)}</div>
          </div>

          <div class="pill" aria-label="Point stepper">
            <button class="btnMinus" aria-label="Minus" type="button" ${pts<=0?'disabled':''}>−</button>
            <div class="pill__num">${pts}</div>
            <button class="btnPlus" aria-label="Plus" type="button" ${plusDisabled?'disabled':''}>+</button>
          </div>

          <div class="muted small" style="text-align:right">
            ${totalPts ? Math.round(pts/totalPts*100) : 0}%
          </div>
        </div>
      `;
    }).join('');

    const hint = allocationHint(rev);

    return `
      <div class="grid2">
        <div class="vstack">
          <div class="card card--flat">
            <div style="font-weight:900">Allocate strengths</div>
            <div class="muted small" style="margin-top:6px">
              Allocate <b>${totalPts}</b> total points across up to <b>${maxStrengths}</b> strengths.
              Max <b>${maxPerSkill}</b> per skill. At most <b>${state.constraints.maxFiveCount}</b> skills can be a 5.
            </div>

            <div class="kpiRow" style="margin-top:12px">
              <div class="kpiPill">Allocated: <code>${allocated}</code> / <code>${totalPts}</code></div>
              <div class="kpiPill">Remaining: <code>${remaining}</code></div>
              <div class="kpiPill">Strengths used: <code>${nonzeroCount(rev.allocations)}</code> / <code>${maxStrengths}</code></div>
            </div>

            <div class="progress" style="margin-top:12px" aria-label="Allocation progress">
              <div class="progress__bar" style="width:${pct}%"></div>
            </div>

            <div class="help" style="margin-top:12px">
              ${escapeHtml(hint)}
            </div>

            <div class="hstack" style="justify-content:space-between; margin-top:12px">
              <button class="btn" id="clearAlloc" type="button">Clear allocation</button>
              <button class="btn" id="autoFill" type="button">Auto-fill remaining</button>
            </div>
          </div>

          ${priorSummaryCard(rev.previous)}
        </div>

        <div class="vstack">
          ${rows}
        </div>
      </div>

      <div class="hstack" style="justify-content:space-between; margin-top: 14px">
        <button class="btn" id="backStep1" type="button">← Back</button>
        <button class="btn btn--primary" id="goStep3" type="button">Next: Evidence & growth →</button>
      </div>
    `;
  }

  function allocationHint(rev){
    const totalPts = Number(rev.totalPoints)||0;
    const allocated = totalAllocated(rev.allocations);
    const remaining = totalPts - allocated;

    if(remaining > 0) return `Allocate ${remaining} more point(s).`;
    if(remaining < 0) return `Remove ${Math.abs(remaining)} point(s).`;

    // Allocation sum matches, now check structural rules for current rating tier
    const rOrder = ratingOrder(rev.ratingLevelId);
    const atLeast4 = countAtLeast(rev.allocations, 4);
    const fives = countEqual(rev.allocations, 5);
    const nz = nonzeroCount(rev.allocations);

    if(nz > state.constraints.maxStrengthsNonZero) return `Reduce selected strengths to ${state.constraints.maxStrengthsNonZero} or fewer.`;
    if(fives > state.constraints.maxFiveCount) return `Reduce the number of 5s to ${state.constraints.maxFiveCount} or fewer.`;

    if(rOrder >= 4 && atLeast4 < state.constraints.exceedsPlusMinFourCount){
      return `Exceeds+ requires at least ${state.constraints.exceedsPlusMinFourCount} skills at 4+.`;
    }
    if(rOrder >= 3 && atLeast4 < state.constraints.meetsPlusMinFourCount){
      return `Meets+ requires at least ${state.constraints.meetsPlusMinFourCount} skill at 4+.`;
    }
    return 'Allocation looks good.';
  }

  function step3Evidence(rev){
    const requiredAttrs = topAttributesByPoints(rev.allocations);
    const requiredLabels = requiredAttrs.map(attrName);

    const explain = requiredAttrs.length
      ? `Evidence is required for your top strength signals: <b>${escapeHtml(requiredLabels.join(', '))}</b>.`
      : 'Allocate points first to identify top strengths for evidence.';

    const evidenceByAttr = {};
    (rev.evidence||[]).forEach(ev => {
      evidenceByAttr[ev.attributeId] = evidenceByAttr[ev.attributeId] || [];
      evidenceByAttr[ev.attributeId].push(ev);
    });

    const targets = requiredAttrs.length ? requiredAttrs : state.attributes.slice(0,2).map(a=>a.id);

    const evidenceCards = targets.map(attrId => {
      const evs = evidenceByAttr[attrId] || [];

      const list = evs.map((ev, idx) => `
        <div class="card card--flat">
          <div class="hstack" style="justify-content:space-between">
            <div style="font-weight:900">${escapeHtml(ev.title || `Evidence #${idx+1}`)}</div>
            <button class="btn btn--danger btnDelEvidence" type="button" data-evid="${ev.id}">Delete</button>
          </div>
          <div class="muted small" style="margin-top:4px">Added ${escapeHtml(formatDate(ev.createdAt))}</div>

          <div class="grid2" style="margin-top:12px">
            <div>
              <label class="muted small">Situation / context</label>
              <textarea class="eSituation" data-evid="${ev.id}">${escapeHtml(ev.situation||'')}</textarea>
            </div>
            <div>
              <label class="muted small">Actions</label>
              <textarea class="eActions" data-evid="${ev.id}">${escapeHtml(ev.actions||'')}</textarea>
            </div>
          </div>

          <div class="grid2" style="margin-top:12px">
            <div>
              <label class="muted small">Impact (required)</label>
              <textarea class="eImpact" data-evid="${ev.id}">${escapeHtml(ev.impact||'')}</textarea>
            </div>
            <div>
              <label class="muted small">Link (optional)</label>
              <input class="input eLink" data-evid="${ev.id}" value="${escapeHtml(ev.links||'')}" placeholder="https://..." />
            </div>
          </div>
        </div>
      `).join('');

      return `
        <div class="card card--flat">
          <div class="hstack" style="justify-content:space-between">
            <div>
              <div style="font-weight:900">${escapeHtml(attrName(attrId))}</div>
              <div class="muted small">${escapeHtml(state.attributes.find(a=>a.id===attrId)?.desc || '')}</div>
            </div>
            <button class="btn btn--primary btnAddEvidence" type="button" data-attr="${attrId}">+ Add evidence</button>
          </div>
          <div class="muted small" style="margin-top:10px">
            Keep it tight: <b>Situation → Actions → Impact</b>. One or two examples is enough.
          </div>
          <div class="vstack" style="margin-top:10px">
            ${list || `<div class="muted small">No evidence yet.</div>`}
          </div>
        </div>
      `;
    }).join('');

    // Growth focus
    const gf = rev.growthFocus || [];
    const gfIds = new Set(gf.map(x => x.attributeId).filter(Boolean));
    const chips = state.attributes.map(a => {
      const active = gfIds.has(a.id);
      return `<button class="chip ${active?'chip--active':''}" data-gf="${a.id}" type="button">${escapeHtml(a.name)}</button>`;
    }).join('');

    const gfList = gf.map((g, idx) => `
      <tr>
        <td style="font-weight:800">${escapeHtml(g.label || attrName(g.attributeId))}</td>
        <td><input class="input gfNotes" data-gfidx="${idx}" value="${escapeHtml(g.notes||'')}" placeholder="Optional notes"/></td>
        <td style="text-align:right"><button class="btn btn--danger btnRemoveGf" type="button" data-gfidx="${idx}">Remove</button></td>
      </tr>
    `).join('');

    return `
      <div class="help">${explain}</div>

      <div class="vstack" style="margin-top:12px">
        ${evidenceCards}
      </div>

      <div class="card card--flat">
        <div style="font-weight:900">Growth focus (required)</div>
        <div class="muted small" style="margin-top:6px">Pick <b>1–2</b> areas that would most increase impact next cycle.</div>
        <div class="chips" id="gfChips" style="margin-top:12px">${chips}</div>

        <div class="muted small" style="margin-top:12px">Selected:</div>
        <table class="table" style="margin-top:10px">
          <thead>
            <tr><th>Area</th><th>Notes</th><th></th></tr>
          </thead>
          <tbody>
            ${gfList || `<tr><td colspan="3" class="muted small">None selected yet.</td></tr>`}
          </tbody>
        </table>

        <div style="margin-top:12px">
          <label class="muted small">Support needed (optional)</label>
          <textarea id="supportNeeded">${escapeHtml(rev.supportNeeded||'')}</textarea>
        </div>
      </div>

      <div class="hstack" style="justify-content:space-between; margin-top: 14px">
        <button class="btn" id="backStep2" type="button">← Back</button>
        <button class="btn btn--primary" id="goStep4" type="button">Next: Preview & submit →</button>
      </div>
    `;
  }

  function step4Preview(rev, emp){
    const rating = getRatingLevel(rev.ratingLevelId);
    const totalPts = rev.totalPoints;
    const alloc = rev.allocations || {};
    const top = topAttributesByPoints(alloc);

    const bars = state.attributes.map(a => {
      const pts = Number(alloc[a.id]||0);
      const pct = totalPts ? Math.round(pts/totalPts*100) : 0;
      return `
        <div class="bar">
          <div class="bar__label">${escapeHtml(a.name)}</div>
          <div class="bar__track"><div class="bar__fill" style="width:${pct}%"></div></div>
          <div class="bar__val">${pts}</div>
        </div>
      `;
    }).join('');

    const requiredAttrs = topAttributesByPoints(alloc);
    const evidenceSummary = (rev.evidence||[])
      .filter(ev => requiredAttrs.includes(ev.attributeId))
      .map(ev => `
        <div class="card card--flat">
          <div style="font-weight:900">${escapeHtml(attrName(ev.attributeId))}: ${escapeHtml(ev.title||'Evidence')}</div>
          <div class="muted small" style="margin-top:8px"><b>Impact:</b> ${escapeHtml(ev.impact||'')}</div>
        </div>
      `).join('');

    const gf = (rev.growthFocus||[]).map(g => `• ${escapeHtml(g.label || attrName(g.attributeId))}${g.notes ? ` — <span class="muted small">${escapeHtml(g.notes)}</span>`:''}`).join('<br/>');

    const issues = validateReview(rev);
    const canSubmit = issues.length === 0;

    const deltaHtml = rev.previous ? buildDeltaTable(rev.previous.allocations, alloc) : '';

    return `
      <div class="grid2">
        <div class="vstack">
          <div class="card card--flat">
            <div style="font-weight:900">Review summary</div>
            <div class="muted small" style="margin-top:10px">Employee</div>
            <div style="font-weight:900">${escapeHtml(emp.name)} — ${escapeHtml(emp.title)} • ${escapeHtml(emp.team)}</div>

            <div class="muted small" style="margin-top:10px">Overall rating</div>
            <div style="font-weight:900">${escapeHtml(rating ? rating.label : '—')}</div>

            <div class="muted small" style="margin-top:10px">Top strengths (by allocation)</div>
            <div>${top.length ? escapeHtml(top.map(attrName).join(', ')) : '—'}</div>

            <div style="margin-top:14px">
              <label class="muted small">Manager narrative (optional)</label>
              <textarea id="managerSummary" placeholder="Optional narrative tying impact together.">${escapeHtml(rev.managerSummary||'')}</textarea>
              <div class="muted small" style="margin-top:6px">
                Tip: keep it short — the strength allocation + evidence carry most of the meaning.
              </div>
            </div>
          </div>

          <div class="card card--flat">
            <div style="font-weight:900">Growth focus</div>
            <div class="muted small" style="margin-top:8px">${gf || '—'}</div>
            ${rev.supportNeeded ? `<div class="muted small" style="margin-top:10px"><b>Support needed:</b> ${escapeHtml(rev.supportNeeded)}</div>` : ''}
          </div>

          ${rev.previous ? `
            <div class="card card--flat">
              <div style="font-weight:900">Change since last cycle</div>
              <div class="muted small" style="margin-top:6px">${escapeHtml(rev.previous.cycleName)} → ${escapeHtml(state.cycles.current.name)}</div>
              ${deltaHtml}
            </div>
          ` : ''}
        </div>

        <div class="card card--flat">
          <div style="font-weight:900">Strength profile</div>
          <div class="muted small" style="margin-top:6px">“Where impact was most visible this cycle.”</div>
          <div class="barchart">${bars}</div>

          <div class="hr"></div>
          <div style="font-weight:900">Evidence (top strengths)</div>
          <div class="vstack" style="margin-top:10px">
            ${evidenceSummary || `<div class="muted small">No evidence yet.</div>`}
          </div>
        </div>
      </div>

      <div class="hstack" style="justify-content:space-between; margin-top: 14px">
        <button class="btn" id="backStep3" type="button">← Back</button>
        <div class="hstack">
          <button class="btn" id="saveDraft" type="button">Save</button>
          <button class="btn btn--primary" id="submitReview" type="button" ${canSubmit ? '' : 'disabled'}>Submit review</button>
        </div>
      </div>

      ${!canSubmit ? `
        <div class="help" style="margin-top:12px">
          Submission is disabled until all requirements are met (allocation, standards, evidence, and growth focus).
        </div>
      `:''}
    `;
  }

  
  function buildAllocTable(alloc){
    const rows = state.attributes.map(a => {
      const v = Number((alloc||{})[a.id]||0);
      return `
        <tr>
          <td style="font-weight:800">${escapeHtml(a.name)}</td>
          <td style="font-family:var(--mono)">${v}</td>
        </tr>
      `;
    }).join('');

    return `
      <table class="table" style="margin-top:10px">
        <thead><tr><th>Skill</th><th>Points</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    `;
  }

function buildDeltaTable(prevAlloc, curAlloc){
    const rows = state.attributes.map(a => {
      const p = Number((prevAlloc||{})[a.id]||0);
      const c = Number((curAlloc||{})[a.id]||0);
      const d = c - p;
      const sign = d > 0 ? '+' : '';
      const badge = d === 0 ? '' : (d > 0 ? '<span class="badge badge--ok">Up</span>' : '<span class="badge badge--warn">Down</span>');
      return `
        <tr>
          <td style="font-weight:800">${escapeHtml(a.name)}</td>
          <td style="font-family:var(--mono)">${p}</td>
          <td style="font-family:var(--mono)">${c}</td>
          <td style="font-family:var(--mono)">${sign}${d}</td>
          <td style="text-align:right">${badge}</td>
        </tr>
      `;
    }).join('');

    return `
      <table class="table" style="margin-top:10px">
        <thead><tr><th>Skill</th><th>Prior</th><th>Current</th><th>Δ</th><th></th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    `;
  }

  function wireReview(empId, query){
    const emp = getEmployee(empId);
    if(!emp) return;
    const rev = getReview(empId);
    const step = clampInt(Number(query.get('step') || '1'), 1, 4);

    // Stepper navigation
    $$('.step').forEach(s => {
      s.addEventListener('click', () => {
        const st = s.getAttribute('data-step');
        location.hash = `#/review/${empId}?step=${st}`;
      });
    });

    // Step 1
    const ratingSelect = $('#ratingSelect');
    if(ratingSelect){
      ratingSelect.addEventListener('change', () => {
        rev.ratingLevelId = ratingSelect.value;
        const r = getRatingLevel(rev.ratingLevelId);
        rev.totalPoints = r ? r.points : 0;

        // Clamp per-skill to max and normalize sum down if needed
        clampAllocationToConstraints(rev);
        saveState();
        showToast('Rating updated. Point budget recalculated.');
        render();
      });

      $('#goStep2').addEventListener('click', () => location.hash = `#/review/${empId}?step=2`);
    }

    // Step 2
    const back1 = $('#backStep1');
    if(back1) back1.addEventListener('click', () => location.hash = `#/review/${empId}?step=1`);

    const go3 = $('#goStep3');
    if(go3) go3.addEventListener('click', () => location.hash = `#/review/${empId}?step=3`);

    const clearAlloc = $('#clearAlloc');
    if(clearAlloc){
      clearAlloc.addEventListener('click', () => {
        rev.allocations = Object.fromEntries(state.attributes.map(a => [a.id, 0]));
        saveState();
        render();
        showToast('Allocation cleared.');
      });
    }

    const autoFill = $('#autoFill');
    if(autoFill){
      autoFill.addEventListener('click', () => {
        autoFillRemaining(rev);
        saveState();
        render();
        showToast('Remaining points allocated.');
      });
    }

    const priorBtn = $('#viewPriorDetails');
    if(priorBtn){
      priorBtn.addEventListener('click', () => {
        const prev = rev.previous;
        if(!prev) return;
        const body = `
          <div class="vstack">
            <div class="help">
              <b>${escapeHtml(prev.cycleName)}</b><br/>
              Rating: <b>${escapeHtml(getRatingLevel(prev.ratingLevelId)?.label || '—')}</b> • Budget: <b>${prev.totalPoints}</b>
            </div>
            ${buildAllocTable(prev.allocations)}
            <div class="muted small">Tip: Use this as context, not as a template. Your current allocation should reflect this cycle.</div>
          </div>
        `;
        openModal({ title: 'Prior cycle — details', bodyHtml: body, footerHtml: `<button class="btn btn--primary" id="mOk" type="button">Done</button>` });
        $('#mOk').addEventListener('click', closeModal);
      });
    }

    $$('.allocRow').forEach(row => {
      const attrId = row.getAttribute('data-attr');
      const minus = $('.btnMinus', row);
      const plus = $('.btnPlus', row);

      if(minus) minus.addEventListener('click', () => adjustPoints(empId, attrId, -1));
      if(plus) plus.addEventListener('click', () => adjustPoints(empId, attrId, +1));
    });

    $$('.infoBtn').forEach(btn => {
      btn.addEventListener('click', () => {
        const attrId = btn.getAttribute('data-attr');
        const a = state.attributes.find(x => x.id === attrId);
        if(!a) return;
        const body = `
          <div class="vstack">
            <div class="help">
              <b>${escapeHtml(a.name)}</b><br/>
              ${escapeHtml(a.desc)}
            </div>
            <div>
              <div class="muted small" style="font-weight:900; margin-top:10px">Example signals</div>
              <ul style="margin:8px 0 0 18px; color: #1f2937">
                ${a.examples.map(ex => `<li>${escapeHtml(ex)}</li>`).join('')}
              </ul>
            </div>
          </div>
        `;
        openModal({ title: a.name, bodyHtml: body, footerHtml: `<button class="btn btn--primary" id="mOk" type="button">Done</button>` });
        $('#mOk').addEventListener('click', closeModal);
      });
    });

    // Step 3 evidence + growth
    const back2 = $('#backStep2');
    if(back2) back2.addEventListener('click', () => location.hash = `#/review/${empId}?step=2`);

    const go4 = $('#goStep4');
    if(go4) go4.addEventListener('click', () => location.hash = `#/review/${empId}?step=4`);

    $$('.btnAddEvidence').forEach(btn => {
      btn.addEventListener('click', () => {
        const attrId = btn.getAttribute('data-attr');
        addEvidence(empId, attrId);
        saveState();
        render();
        showToast('Evidence added.');
      });
    });

    // Delete evidence buttons were created with class mismatch in template; handle by attribute selector
    $$('button[data-evid]').forEach(btn => {
      if(btn.textContent.trim() !== 'Delete') return;
      btn.addEventListener('click', () => {
        const evid = btn.getAttribute('data-evid');
        const idx = (rev.evidence||[]).findIndex(e => e.id === evid);
        if(idx >= 0){
          rev.evidence.splice(idx, 1);
          saveState();
          render();
          showToast('Evidence removed.');
        }
      });
    });

    $$('.eSituation').forEach(t => t.addEventListener('input', () => updateEvidenceField(empId, t.dataset.evid, 'situation', t.value)));
    $$('.eActions').forEach(t => t.addEventListener('input', () => updateEvidenceField(empId, t.dataset.evid, 'actions', t.value)));
    $$('.eImpact').forEach(t => t.addEventListener('input', () => updateEvidenceField(empId, t.dataset.evid, 'impact', t.value)));
    $$('.eLink').forEach(i => i.addEventListener('input', () => updateEvidenceField(empId, i.dataset.evid, 'links', i.value)));

    const supportNeeded = $('#supportNeeded');
    if(supportNeeded){
      supportNeeded.addEventListener('input', () => {
        rev.supportNeeded = supportNeeded.value;
        saveState();
      });
    }

    $$('.chip').forEach(ch => {
      ch.addEventListener('click', () => {
        const attrId = ch.getAttribute('data-gf');
        toggleGrowthFocus(empId, attrId);
        saveState();
        render();
      });
    });

    $$('.gfNotes').forEach(inp => {
      inp.addEventListener('input', () => {
        const idx = Number(inp.dataset.gfidx);
        if(!rev.growthFocus || !rev.growthFocus[idx]) return;
        rev.growthFocus[idx].notes = inp.value;
        saveState();
      });
    });

    $$('.btnRemoveGf').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.gfidx);
        if(rev.growthFocus && rev.growthFocus[idx]){
          rev.growthFocus.splice(idx, 1);
          saveState();
          render();
        }
      });
    });

    // Step 4
    const back3 = $('#backStep3');
    if(back3) back3.addEventListener('click', () => location.hash = `#/review/${empId}?step=3`);

    const managerSummary = $('#managerSummary');
    if(managerSummary){
      managerSummary.addEventListener('input', () => {
        rev.managerSummary = managerSummary.value;
        saveState();
      });
    }

    const saveDraftBtn = $('#saveDraft');
    if(saveDraftBtn){
      saveDraftBtn.addEventListener('click', () => {
        saveState();
        showToast('Saved.');
      });
    }

    const submitReviewBtn = $('#submitReview');
    if(submitReviewBtn){
      submitReviewBtn.addEventListener('click', () => {
        const issues = validateReview(rev);
        if(issues.length){
          showToast('Please resolve requirements before submitting.');
          return;
        }
        rev.status = 'SUBMITTED';
        rev.submittedAt = new Date().toISOString();
        saveState();
        showToast('Review submitted.');
        location.hash = '#/my-team';
      });
    }
  }

  // ---------- Allocation logic ----------
  function clampAllocationToConstraints(rev){
    const maxPerSkill = state.constraints.maxPointsPerSkill;
    const maxStrengths = state.constraints.maxStrengthsNonZero;
    const maxFiveCount = state.constraints.maxFiveCount;

    // clamp each
    for(const a of state.attributes){
      const cur = Number(rev.allocations[a.id]||0);
      rev.allocations[a.id] = clampInt(cur, 0, maxPerSkill);
    }

    // enforce max 2 fives by clamping extras down to 4 (on smallest 5s doesn't matter)
    let fives = countEqual(rev.allocations, 5);
    if(fives > maxFiveCount){
      const fiveAttrs = Object.entries(rev.allocations).filter(([,v]) => Number(v)===5).map(([k]) => k);
      // drop extras to 4 starting from end
      for(let i = maxFiveCount; i < fiveAttrs.length; i++){
        rev.allocations[fiveAttrs[i]] = 4;
      }
    }

    // enforce max strengths (drop lowest non-zero to 0 until within limit)
    while(nonzeroCount(rev.allocations) > maxStrengths){
      const nonz = Object.entries(rev.allocations)
        .map(([k,v]) => ({k, v:Number(v)||0}))
        .filter(x => x.v > 0)
        .sort((a,b)=> a.v - b.v); // smallest first
      if(!nonz.length) break;
      rev.allocations[nonz[0].k] = 0;
    }

    normalizeDownToTotal(rev);
  }

  function normalizeDownToTotal(rev){
    const totalPts = Number(rev.totalPoints)||0;
    const alloc = rev.allocations || {};
    let allocated = totalAllocated(alloc);
    if(allocated <= totalPts) return;

    // Reduce from largest allocations first
    const attrs = Object.entries(alloc).map(([attrId, pts]) => ({attrId, pts:Number(pts)||0}))
      .sort((a,b)=>b.pts - a.pts);

    let extra = allocated - totalPts;
    for(const a of attrs){
      if(extra <= 0) break;
      const canReduce = Math.min(a.pts, extra);
      if(canReduce > 0){
        alloc[a.attrId] = a.pts - canReduce;
        extra -= canReduce;
        a.pts = alloc[a.attrId];
      }
    }
  }

  function adjustPoints(empId, attrId, delta){
    const rev = getReview(empId);
    const totalPts = Number(rev.totalPoints)||0;
    const maxPerSkill = state.constraints.maxPointsPerSkill;
    const maxStrengths = state.constraints.maxStrengthsNonZero;

    const alloc = rev.allocations;
    const cur = Number(alloc[attrId]||0);
    let next = cur + delta;

    // clamp to [0,maxPerSkill]
    next = clampInt(next, 0, maxPerSkill);

    // enforce max strengths when turning on a new skill
    if(delta > 0 && cur === 0 && next > 0 && nonzeroCount(alloc) >= maxStrengths){
      showToast(`Max ${maxStrengths} strengths. Reduce another to 0 first.`);
      return;
    }

    // enforce max 2 fives when trying to reach 5
    if(delta > 0 && cur === 4 && next === 5 && countEqual(alloc, 5) >= state.constraints.maxFiveCount){
      showToast(`Max ${state.constraints.maxFiveCount} skills can be a 5.`);
      return;
    }

    // If increasing and budget is full, steal from another skill (largest first).
    const allocated = totalAllocated(alloc);
    if(delta > 0 && allocated >= totalPts){
      const others = Object.entries(alloc)
        .map(([k,v]) => ({k, v:Number(v)||0}))
        .filter(x => x.k !== attrId && x.v > 0)
        .sort((a,b)=> b.v - a.v);

      if(!others.length){
        showToast('No points available to reassign (reduce another skill first).');
        return;
      }
      // remove one from the largest other (if it becomes 0, it frees a strength slot)
      alloc[others[0].k] = others[0].v - 1;
    }

    alloc[attrId] = next;

    // hard clamps
    clampAllocationToConstraints(rev);

    saveState();
    render();
  }

  function autoFillRemaining(rev){
    // Distribute remaining points into existing non-zero skills first, then into new skills (up to maxStrengths),
    // preferring currently highest skills, without violating cap 5 or max 2 fives.
    const maxPerSkill = state.constraints.maxPointsPerSkill;
    const maxStrengths = state.constraints.maxStrengthsNonZero;

    const alloc = rev.allocations;
    const totalPts = Number(rev.totalPoints)||0;

    let remaining = totalPts - totalAllocated(alloc);
    if(remaining <= 0) return;

    // Candidate list: first non-zero skills, then zero skills.
    const ranked = Object.entries(alloc)
      .map(([k,v]) => ({k, v:Number(v)||0}))
      .sort((a,b)=> b.v - a.v);

    // Try to fill up existing strengths
    for(const item of ranked){
      if(remaining <= 0) break;
      if(item.v <= 0) continue;

      while(remaining > 0 && alloc[item.k] < maxPerSkill){
        // enforce max 2 fives
        if(alloc[item.k] === 4 && countEqual(alloc, 5) >= state.constraints.maxFiveCount) break;
        alloc[item.k] += 1;
        remaining -= 1;
      }
    }

    // Then add new strengths if allowed
    for(const item of ranked){
      if(remaining <= 0) break;
      if(alloc[item.k] > 0) continue;
      if(nonzeroCount(alloc) >= maxStrengths) break;

      // add at least 1 point
      alloc[item.k] = 1;
      remaining -= 1;

      // then optionally top it up to 3 before moving on (keeps allocations from being too thin)
      while(remaining > 0 && alloc[item.k] < Math.min(3, maxPerSkill)){
        alloc[item.k] += 1;
        remaining -= 1;
      }
    }
  }

  // ---------- Evidence + Growth focus ----------
  function addEvidence(empId, attrId){
    const rev = getReview(empId);
    const id = 'ev_' + Math.random().toString(36).slice(2,9);
    rev.evidence = rev.evidence || [];
    rev.evidence.unshift({
      id,
      attributeId: attrId,
      title: '',
      situation: '',
      actions: '',
      impact: '',
      links: '',
      createdAt: new Date().toISOString()
    });
  }

  function updateEvidenceField(empId, evidId, field, value){
    const rev = getReview(empId);
    const ev = (rev.evidence||[]).find(e => e.id === evidId);
    if(!ev) return;
    ev[field] = value;
    saveState();
  }

  function toggleGrowthFocus(empId, attrId){
    const rev = getReview(empId);
    rev.growthFocus = rev.growthFocus || [];
    const idx = rev.growthFocus.findIndex(g => g.attributeId === attrId);
    if(idx >= 0){
      rev.growthFocus.splice(idx, 1);
      return;
    }
    if(rev.growthFocus.length >= state.constraints.growthFocusMax){
      showToast(`Limit growth focus to ${state.constraints.growthFocusMax} items.`);
      return;
    }
    rev.growthFocus.push({ attributeId: attrId, label: attrName(attrId), notes: '' });
  }

  // ---------- Employee view ----------
  function viewEmployee(empId){
    const emp = getEmployee(empId);
    if(!emp) return notFound();

    const rev = getReview(empId);
    const rating = getRatingLevel(rev.ratingLevelId);
    const totalPts = rev.totalPoints;
    const alloc = rev.allocations || {};

    const bars = state.attributes.map(a => {
      const pts = Number(alloc[a.id]||0);
      const pct = totalPts ? Math.round(pts/totalPts*100) : 0;
      return `
        <div class="bar">
          <div class="bar__label">${escapeHtml(a.name)}</div>
          <div class="bar__track"><div class="bar__fill" style="width:${pct}%"></div></div>
          <div class="bar__val">${pts}</div>
        </div>
      `;
    }).join('');

    const top = topAttributesByPoints(alloc).map(attrName).join(', ') || '—';
    const gf = (rev.growthFocus||[]).map(g => `<li><b>${escapeHtml(g.label || attrName(g.attributeId))}</b>${g.notes ? ` — <span class="muted small">${escapeHtml(g.notes)}</span>` : ''}</li>`).join('');

    const evidence = (rev.evidence||[]).map(ev => `
      <div class="card card--flat">
        <div style="font-weight:900">${escapeHtml(attrName(ev.attributeId))}: ${escapeHtml(ev.title||'Evidence')}</div>
        <div class="muted small" style="margin-top:8px"><b>Impact:</b> ${escapeHtml(ev.impact||'')}</div>
        ${ev.links ? `<div class="muted small" style="margin-top:6px"><b>Link:</b> ${escapeHtml(ev.links)}</div>` : ''}
      </div>
    `).join('');

    const right = `<div class="hstack">${statusBadge(rev.status)}</div>`;

    return `
      ${pageHeader(`Employee View — ${emp.name}`, 'This is what an employee would see after release. Points show where impact was most visible this cycle.', right)}
      <div class="grid2">
        <div class="card">
          <div style="font-weight:900">Overall rating</div>
          <div style="margin-top:8px; font-weight:900">${escapeHtml(rating ? rating.label : '—')}</div>
          <div class="muted small" style="margin-top:6px">${escapeHtml(rating ? rating.desc : '')}</div>

          <hr class="hr"/>
          <div style="font-weight:900">Top strengths</div>
          <div style="margin-top:8px">${escapeHtml(top)}</div>

          <hr class="hr"/>
          <div style="font-weight:900">Growth focus</div>
          ${gf ? `<ul style="margin:8px 0 0 18px">${gf}</ul>` : `<div class="muted small" style="margin-top:8px">—</div>`}
          ${rev.supportNeeded ? `<div class="muted small" style="margin-top:10px"><b>Support needed:</b> ${escapeHtml(rev.supportNeeded)}</div>` : ''}
        </div>

        <div class="card">
          <div style="font-weight:900">Strength profile</div>
          <div class="muted small" style="margin-top:6px">“Where impact was most visible this cycle.”</div>
          <div class="barchart">${bars}</div>
        </div>
      </div>

      <div class="card">
        <div style="font-weight:900">Evidence</div>
        <div class="vstack" style="margin-top:10px">
          ${evidence || `<div class="muted small">No evidence available yet.</div>`}
        </div>
      </div>

      <div class="hstack" style="justify-content:flex-end">
        <a class="btn" href="#/my-team">Back to My Team</a>
      </div>
    `;
  }

  function wireEmployee(){ /* no-op */ }

  // ---------- Calibration ----------
  function viewCalibration(){
    const u = getCurrentUser();
    const emps = (u && u.role === 'HR') ? state.users.employees.slice() : (u ? orgReportsOf(u.id) : state.users.employees.slice());
    const rows = emps.map(emp => {
      const rev = getReview(emp.id);
      const rating = getRatingLevel(rev.ratingLevelId);
      const alloc = rev.allocations || {};
      const top2 = topAttributesByPoints(alloc).slice(0,2).map(attrName).join(', ') || '—';

      const missingEvidenceFlag = (() => {
        const req = topAttributesByPoints(alloc);
        if(!req.length) return '';
        const byAttr = {};
        (rev.evidence||[]).forEach(ev => byAttr[ev.attributeId] = (byAttr[ev.attributeId]||0)+1);
        return req.some(a => (byAttr[a]||0) < state.constraints.evidenceMinPerAttr) ? 'Missing evidence' : '';
      })();

      const issues = validateReview(rev);
      const incomplete = issues.length ? 'Incomplete requirements' : '';

      const flags = [missingEvidenceFlag, incomplete].filter(Boolean).map(f => `<span class="badge badge--warn">${escapeHtml(f)}</span>`).join(' ');

      return `
        <tr>
          <td>
            <div style="font-weight:900">${escapeHtml(emp.name)}</div>
            <div class="muted small">${escapeHtml(emp.team)} • ${escapeHtml(emp.title)}</div>
          </td>
          <td>${statusBadge(rev.status)}</td>
          <td>${escapeHtml(rating ? rating.label : '—')}</td>
          <td class="muted small">${escapeHtml(top2)}</td>
          <td>${flags || '<span class="muted small">—</span>'}</td>
          <td style="text-align:right">
            <button class="btn btn--primary btnRequestChange" type="button" data-emp="${emp.id}">Request change</button>
          </td>
        </tr>
      `;
    }).join('');

    return `
      ${pageHeader('Calibration', 'Lightweight calibration view. Calibration can request changes (it does not edit the manager review directly).')}
      <div class="card">
        <table class="table">
          <thead>
            <tr>
              <th>Employee</th>
              <th>Status</th>
              <th>Rating</th>
              <th>Top strengths</th>
              <th>Flags</th>
              <th></th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    `;
  }

  function wireCalibration(){
    $$('.btnRequestChange').forEach(btn => {
      btn.addEventListener('click', () => {
        const empId = btn.getAttribute('data-emp');
        const emp = getEmployee(empId);
        const rev = getReview(empId);
        const current = getRatingLevel(rev.ratingLevelId);

        const options = state.ratingLevels
          .sort((a,b)=>a.order-b.order)
          .map(r => `<option value="${r.id}" ${rev.ratingLevelId===r.id?'selected':''}>${escapeHtml(r.label)} (${r.points})</option>`)
          .join('');

        const body = `
          <div class="vstack">
            <div class="help">
              Request a change for <b>${escapeHtml(emp.name)}</b>. This creates a calibration request and sets the review to <b>Revision required</b>.
            </div>
            <div>
              <label class="muted small">Proposed rating</label>
              <select id="calProposed">${options}</select>
            </div>
            <div>
              <label class="muted small">Rationale</label>
              <textarea id="calRationale" placeholder="Explain why you’re requesting a change (short, specific)."></textarea>
            </div>
            <div class="muted small">Current: ${escapeHtml(current ? current.label : '—')}</div>
          </div>
        `;

        const footer = `
          <button class="btn" id="calCancel" type="button">Cancel</button>
          <button class="btn btn--primary" id="calSubmit" type="button">Submit request</button>
        `;

        openModal({ title: 'Calibration request', bodyHtml: body, footerHtml: footer });

        $('#calCancel').addEventListener('click', closeModal);
        $('#calSubmit').addEventListener('click', () => {
          const proposedId = $('#calProposed').value;
          const rationale = $('#calRationale').value.trim();
          if(!rationale){
            showToast('Please add a rationale.');
            return;
          }

          rev.calibration = rev.calibration || { requests: [] };
          rev.calibration.requests.unshift({
            id: 'cr_' + Math.random().toString(36).slice(2,9),
            createdAt: new Date().toISOString(),
            proposedRatingLevelId: proposedId,
            rationale
          });

          rev.status = 'REVISION_REQUIRED';
          saveState();
          closeModal();
          render();
          showToast('Calibration request submitted.');
        });
      });
    });
  }

  // ---------- Insights (Executive dashboard) ----------
  function viewInsights(){
    const u = getCurrentUser();
    const base = (u && u.role === 'HR') ? state.users.employees.slice() : (u ? orgReportsOf(u.id) : state.users.employees.slice());

    const teams = Array.from(new Set(base.map(e => e.team))).sort();
    const jobFamilies = Array.from(new Set(base.map(e => e.jobFamily))).sort();

    const teamOptions = ['All teams', ...teams].map(t => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join('');
    const jfOptions = ['All job families', ...jobFamilies].map(t => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join('');

    const groupOptions = `
      <option value="ALL">All employees</option>
      <option value="EXCEEDS_PLUS">Exceeds+ only</option>
      <option value="MEETS_PLUS">Meets+ only</option>
      <option value="SUBMITTED">Submitted reviews</option>
    `;

    const breakdownOptions = `
      <option value="TEAM">Heatmap by team</option>
      <option value="JOBFAMILY">Heatmap by job family</option>
    `;

    return `
      ${pageHeader('Org Insights', 'A cleaner executive dashboard for reading strength capital, coverage, gaps, clusters, and capability patterns without squinting at tiny charts.')}
      <div class="card">
        <div class="filtersRow">
          <div class="filterField">
            <label class="muted small">Population</label>
            <select id="insGroup">${groupOptions}</select>
          </div>
          <div class="filterField">
            <label class="muted small">Team</label>
            <select id="insTeam">${teamOptions}</select>
          </div>
          <div class="filterField">
            <label class="muted small">Job family</label>
            <select id="insJobFamily">${jfOptions}</select>
          </div>
          <div class="filterField">
            <label class="muted small">Heatmap</label>
            <select id="insBreakdown">${breakdownOptions}</select>
          </div>
        </div>
        <div class="muted small" style="margin-top:12px">Scope: ${escapeHtml((u && u.role==='HR') ? 'Company' : 'My organization')} • Click any skill row or donut card to drill into people behind the signal.</div>
      </div>

      <div id="insDashboard"></div>
    `;
  }

  function wireInsights(){
    const groupSel = $('#insGroup');
    const teamSel = $('#insTeam');
    const jfSel = $('#insJobFamily');
    const brSel = $('#insBreakdown');

    function rerender(){
      const group = groupSel.value;
      const team = teamSel.value;
      const jobFamily = jfSel ? jfSel.value : 'All job families';
      const breakdown = brSel ? brSel.value : 'TEAM';
      $('#insDashboard').innerHTML = insightsDashboardHtml({ group, team, jobFamily, breakdown });
      wireInsightsDrill();
    }

    groupSel.addEventListener('change', rerender);
    teamSel.addEventListener('change', rerender);
    if(jfSel) jfSel.addEventListener('change', rerender);
    if(brSel) brSel.addEventListener('change', rerender);

    rerender();
  }

  function filterEmployees({ group, team, jobFamily }){
    const u = getCurrentUser();
    let emps = (u && u.role === 'HR') ? state.users.employees.slice() : (u ? orgReportsOf(u.id) : state.users.employees.slice());

    if(team && team !== 'All teams') emps = emps.filter(e => e.team === team);
    if(jobFamily && jobFamily !== 'All job families') emps = emps.filter(e => e.jobFamily === jobFamily);

    if(group === 'SUBMITTED'){
      emps = emps.filter(e => getReview(e.id).status === 'SUBMITTED');
    }else if(group === 'EXCEEDS_PLUS'){
      emps = emps.filter(e => ratingOrder(getReview(e.id).ratingLevelId) >= 4);
    }else if(group === 'MEETS_PLUS'){
      emps = emps.filter(e => ratingOrder(getReview(e.id).ratingLevelId) >= 3);
    }

    return emps;
  }

  function computeInsightRows(emps){
    const n = emps.length || 1;
    const totals = Object.fromEntries(state.attributes.map(a => [a.id, 0]));
    const coverage = Object.fromEntries(state.attributes.map(a => [a.id, 0]));
    const elite = Object.fromEntries(state.attributes.map(a => [a.id, 0]));
    let totalCapital = 0;
    let submittedCount = 0;
    let completeAllocCount = 0;

    emps.forEach(e => {
      const rev = getReview(e.id);
      const alloc = rev.allocations || {};
      if(rev.status === 'SUBMITTED') submittedCount += 1;
      if(totalAllocated(alloc) === rev.totalPoints) completeAllocCount += 1;
      totalCapital += rev.totalPoints;
      state.attributes.forEach(a => {
        const v = Number(alloc[a.id]||0);
        totals[a.id] += v;
        if(v > 0) coverage[a.id] += 1;
        if(v === 5) elite[a.id] += 1;
      });
    });

    const allocatedCapital = Object.values(totals).reduce((s,x)=> s + (Number(x)||0), 0);
    const baseline = 1 / state.attributes.length;
    const rows = state.attributes.map(a => ({
      id: a.id,
      name: a.name,
      points: totals[a.id],
      share: totalCapital ? totals[a.id] / totalCapital : 0,
      coveragePct: n ? coverage[a.id] / n : 0,
      elitePct: n ? elite[a.id] / n : 0,
      delta: (totalCapital ? totals[a.id] / totalCapital : 0) - baseline,
    })).sort((a,b)=> b.share - a.share);

    return {
      n,
      totalCapital,
      allocatedCapital,
      baseline,
      rows,
      submittedRate: Math.round((submittedCount / n) * 100),
      completionRate: Math.round((completeAllocCount / n) * 100),
      hhi: rows.reduce((s,r)=> s + (r.share * r.share), 0),
    };
  }

  function donutGradient(rows){
    let cursor = 0;
    const parts = [];
    rows.forEach(r => {
      const pct = Math.max(0, r.share * 100);
      const end = cursor + pct;
      parts.push(`${skillColor(r.id)} ${cursor.toFixed(2)}% ${end.toFixed(2)}%`);
      cursor = end;
    });
    if(cursor < 100) parts.push(`#e5e7eb ${cursor.toFixed(2)}% 100%`);
    return `conic-gradient(${parts.join(', ')})`;
  }

  function skillPieCardsHtml(rows){
    return `
      <div class="pieCardGrid">
        ${rows.map(r => {
          const pct = (r.share * 100);
          return `
            <button class="pieCard attrRow" data-attr="${r.id}" type="button">
              <div class="pieCard__chart" style="background:conic-gradient(${skillColor(r.id)} 0% ${pct.toFixed(2)}%, #edf0f4 ${pct.toFixed(2)}% 100%)">
                <div class="pieCard__inner">
                  <div class="pieCard__pct">${pct.toFixed(1)}%</div>
                </div>
              </div>
              <div class="pieCard__label">${escapeHtml(r.name)}</div>
              <div class="pieCard__meta">${r.points} pts</div>
            </button>`;
        }).join('')}
      </div>`;
  }

  function insightsDashboardHtml({ group, team, jobFamily, breakdown }){
    const emps = filterEmployees({ group, team, jobFamily });
    const { n, totalCapital, allocatedCapital, baseline, rows, submittedRate, completionRate, hhi } = computeInsightRows(emps);

    const maxShare = Math.max(...rows.map(r => r.share), baseline, 0.0001);
    const maxCoverage = Math.max(...rows.map(r => r.coveragePct), 0.01);
    const maxElite = Math.max(...rows.map(r => r.elitePct), 0.01);
    const gaps = rows.filter(r => r.delta < -0.03).slice().sort((a,b)=> a.delta - b.delta).slice(0,3);
    const clusters = rows.filter(r => r.delta > 0.035).slice().sort((a,b)=> b.delta - a.delta).slice(0,3);
    const mostConcentrated = rows[0] || null;
    const groupedStats = computeBalanceStats(filterEmployees({ group, team: 'All teams', jobFamily: 'All job families' }), breakdown === 'JOBFAMILY' ? 'jobFamily' : 'team');

    const capitalBars = rows.map(r => {
      const width = (r.share / maxShare) * 100;
      return `
        <button class="metricRow attrRow" data-attr="${r.id}" type="button">
          <div>
            <div class="metricRow__title">${escapeHtml(r.name)}</div>
            <div class="metricRow__sub">${r.points} pts • ${(r.share*100).toFixed(1)}% of total</div>
          </div>
          <div class="metricRow__track"><div class="metricRow__fill" style="width:${width}%; background:${skillColor(r.id)}"></div></div>
          <div class="metricRow__value">${r.points}</div>
        </button>`;
    }).join('');

    const coverageBars = rows.map(r => {
      const width = (r.coveragePct / maxCoverage) * 100;
      return `
        <button class="miniMetric attrRow" data-attr="${r.id}" type="button">
          <div class="miniMetric__label">${escapeHtml(r.name)}</div>
          <div class="miniMetric__track"><div class="miniMetric__fill" style="width:${width}%"></div></div>
          <div class="miniMetric__value">${(r.coveragePct*100).toFixed(0)}%</div>
        </button>`;
    }).join('');

    const eliteBars = rows.map(r => {
      const width = (r.elitePct / maxElite) * 100;
      return `
        <button class="miniMetric attrRow" data-attr="${r.id}" type="button">
          <div class="miniMetric__label">${escapeHtml(r.name)}</div>
          <div class="miniMetric__track"><div class="miniMetric__fill miniMetric__fill--gold" style="width:${width}%"></div></div>
          <div class="miniMetric__value">${(r.elitePct*100).toFixed(0)}%</div>
        </button>`;
    }).join('');

    const gapRows = rows.map(r => {
      const direction = r.delta >= 0 ? 'Up' : 'Down';
      const cls = r.delta >= 0 ? 'badge badge--ok' : 'badge badge--warn';
      return `
        <tr class="attrRow" data-attr="${r.id}" style="cursor:pointer">
          <td style="font-weight:900">${escapeHtml(r.name)}</td>
          <td style="font-family:var(--mono)">${(r.share*100).toFixed(1)}%</td>
          <td><span class="${cls}">${direction} ${Math.abs(r.delta*100).toFixed(1)} pts</span></td>
          <td style="font-family:var(--mono)">${(r.coveragePct*100).toFixed(0)}%</td>
          <td class="muted small">${r.delta >= 0 ? 'More concentrated than even mix' : 'Underweight vs even mix'}</td>
        </tr>`;
    }).join('');

    const topThree = rows.slice(0,3).map(r => `${r.name} ${(r.share*100).toFixed(1)}%`).join(' • ');
    const pieCharts = skillPieCardsHtml(rows);

    return `
      <div class="kpis" style="margin-top:14px">
        <div class="kpiCard">
          <div class="kpiCard__label">People in view</div>
          <div class="kpiCard__value">${n}</div>
          <div class="kpiCard__sub">Filtered population in this cut.</div>
        </div>
        <div class="kpiCard">
          <div class="kpiCard__label">Strength capital</div>
          <div class="kpiCard__value">${allocatedCapital}</div>
          <div class="kpiCard__sub">Allocated subtotal out of ${totalCapital} total budgeted points.</div>
        </div>
        <div class="kpiCard">
          <div class="kpiCard__label">Review completion</div>
          <div class="kpiCard__value">${completionRate}%</div>
          <div class="kpiCard__sub">Reviews with full allocation and valid signals.</div>
        </div>
        <div class="kpiCard">
          <div class="kpiCard__label">Portfolio concentration</div>
          <div class="kpiCard__value">${(hhi*100).toFixed(1)}</div>
          <div class="kpiCard__sub">Higher means strength capital is clustering into fewer skills.</div>
        </div>
      </div>

      <div class="grid2" style="margin-top:14px">
        <div class="card">
          <div class="hstack" style="justify-content:space-between; align-items:flex-start">
            <div>
              <div style="font-weight:900">Strength capital by skill</div>
              <div class="muted small" style="margin-top:6px">The chart rescales to the strongest skill in the view so differences jump out immediately.</div>
            </div>
            <div class="muted small">Top concentration: ${escapeHtml(mostConcentrated ? mostConcentrated.name : '—')}</div>
          </div>
          <div class="metricScale">Top 3 skills: ${escapeHtml(topThree || '—')}</div>
          <div class="metricRows" style="margin-top:12px">${capitalBars}</div>
        </div>

        <div class="card">
          <div class="hstack" style="justify-content:space-between; align-items:flex-start">
            <div>
              <div style="font-weight:900">Capital mix</div>
              <div class="muted small" style="margin-top:6px">A portfolio view of where strength capital is concentrated.</div>
            </div>
            <div class="muted small">Subtotal ${allocatedCapital} / ${totalCapital}</div>
          </div>
          <div class="portfolioPanel" style="margin-top:14px">
            <div class="portfolioDonut" style="background:${donutGradient(rows)}">
              <div class="portfolioDonut__inner">
                <div class="portfolioDonut__value">${allocatedCapital}</div>
                <div class="portfolioDonut__label">allocated pts</div>
              </div>
            </div>
            <div class="mixLegend">
              ${rows.map(r => `
                <button class="mixLegend__item attrRow" data-attr="${r.id}" type="button">
                  <span class="mixLegend__swatch" style="background:${skillColor(r.id)}"></span>
                  <span class="mixLegend__name">${escapeHtml(r.name)}</span>
                  <span class="mixLegend__val">${(r.share*100).toFixed(1)}%</span>
                </button>`).join('')}
            </div>
          </div>
          <div class="muted small" style="margin-top:14px">Pie cards below replace the old percentage table and make each skill’s share legible at a glance.</div>
          ${pieCharts}
        </div>
      </div>

      <div class="grid2" style="margin-top:14px">
        <div class="card">
          <div style="font-weight:900">Coverage and depth</div>
          <div class="muted small" style="margin-top:6px">Coverage shows how broad a skill is across the population. 5-density shows where the sharpest expert signals live.</div>
          <div class="split" style="margin-top:12px">
            <div>
              <div class="sectionMiniTitle">Coverage (% of people with >0 points)</div>
              <div class="metricScale">Relative scale: highest coverage = 100%</div>
              <div class="miniMetrics" style="margin-top:10px">${coverageBars}</div>
            </div>
            <div>
              <div class="sectionMiniTitle">Elite density (% of people with a 5)</div>
              <div class="metricScale">Relative scale: highest 5-density = 100%</div>
              <div class="miniMetrics" style="margin-top:10px">${eliteBars}</div>
            </div>
          </div>
        </div>

        <div class="card">
          <div style="font-weight:900">Gap finder</div>
          <div class="muted small" style="margin-top:6px">Compare each skill’s share to the even baseline of ${(baseline*100).toFixed(1)}%. Larger negative deltas are clearer gaps; larger positive deltas signal concentration.</div>
          <div class="calloutRow" style="margin-top:12px">
            <div class="callout">
              <div class="callout__label">Biggest gap</div>
              <div class="callout__value">${escapeHtml(gaps[0]?.name || '—')}</div>
              <div class="muted small">${gaps[0] ? `${Math.abs(gaps[0].delta*100).toFixed(1)} pts below even mix.` : 'No major gap in this cut.'}</div>
            </div>
            <div class="callout">
              <div class="callout__label">Biggest cluster</div>
              <div class="callout__value">${escapeHtml(clusters[0]?.name || '—')}</div>
              <div class="muted small">${clusters[0] ? `${(clusters[0].delta*100).toFixed(1)} pts above even mix.` : 'No major concentration spike in this cut.'}</div>
            </div>
            <div class="callout">
              <div class="callout__label">Most balanced ${breakdown === 'JOBFAMILY' ? 'job family' : 'team'}</div>
              <div class="callout__value">${escapeHtml(groupedStats.mostBalanced?.name || '—')}</div>
              <div class="muted small">Most evenly distributed portfolio in the comparison set.</div>
            </div>
          </div>
          <table class="table insightsTable" style="margin-top:12px">
            <thead><tr><th>Skill</th><th>Capital share</th><th>Δ vs baseline</th><th>Coverage</th><th>Readout</th></tr></thead>
            <tbody>${gapRows}</tbody>
          </table>
        </div>
      </div>

      ${computeGroupHeatmap({ group, breakdown, team, jobFamily }).html}
    `;
  }

  function computeBalanceStats(emps, key){
    const groups = Array.from(new Set((emps||[]).map(e => e[key] || '—')));
    const results = groups.map(name => {
      const members = emps.filter(e => (e[key] || '—') === name);
      let capital = 0;
      const totals = Object.fromEntries(state.attributes.map(a => [a.id, 0]));
      members.forEach(e => {
        const rev = getReview(e.id);
        capital += rev.totalPoints;
        state.attributes.forEach(a => { totals[a.id] += Number(rev.allocations[a.id]||0); });
      });
      const shares = state.attributes.map(a => capital ? totals[a.id] / capital : 0);
      const hhi = shares.reduce((s,x)=> s + x*x, 0);
      return { name, hhi, count: members.length };
    }).filter(x => x.count >= 2).sort((a,b)=> a.hhi - b.hhi);
    return {
      mostBalanced: results[0] || null,
      mostConcentrated: results.length ? results[results.length - 1] : null,
    };
  }

  function computeGroupHeatmap({ group, breakdown, team, jobFamily }){
    const key = (breakdown === 'JOBFAMILY') ? 'jobFamily' : 'team';
    const label = (breakdown === 'JOBFAMILY') ? 'Job family' : 'Team';
    const baseline = 1 / state.attributes.length;

    const effectiveTeam = (breakdown === 'TEAM') ? 'All teams' : (team || 'All teams');
    const effectiveJF = (breakdown === 'JOBFAMILY') ? 'All job families' : (jobFamily || 'All job families');
    const emps = filterEmployees({ group, team: effectiveTeam, jobFamily: effectiveJF });
    const groups = Array.from(new Set(emps.map(e => e[key] || '—'))).sort();
    const attrs = state.attributes.map(a => a.id);

    const groupTotals = Object.fromEntries(groups.map(g => [g, Object.fromEntries(attrs.map(a => [a, 0]))]));
    const groupCapital = Object.fromEntries(groups.map(g => [g, 0]));
    const groupCounts = Object.fromEntries(groups.map(g => [g, 0]));

    emps.forEach(e => {
      const rev = getReview(e.id);
      const g = e[key] || '—';
      groupCounts[g] += 1;
      groupCapital[g] += rev.totalPoints;
      attrs.forEach(a => { groupTotals[g][a] += Number(rev.allocations[a]||0); });
    });

    const shares = {};
    const topSkills = {};
    let maxAbsDelta = 0.01;
    groups.forEach(g => {
      shares[g] = {};
      const sorted = attrs.map(a => {
        const s = groupCapital[g] ? groupTotals[g][a] / groupCapital[g] : 0;
        shares[g][a] = s;
        maxAbsDelta = Math.max(maxAbsDelta, Math.abs(s - baseline));
        return { id: a, share: s };
      }).sort((a,b)=> b.share - a.share);
      topSkills[g] = sorted.slice(0,2).map(x => attrName(x.id)).join(' • ');
    });

    const groupsSorted = groups.slice().sort((a,b) => {
      const topA = Math.max(...attrs.map(id => shares[a][id] || 0));
      const topB = Math.max(...attrs.map(id => shares[b][id] || 0));
      return topB - topA;
    });

    const header = `<tr><th>${escapeHtml(label)}</th>${state.attributes.map(a => `<th>${escapeHtml(a.name)}</th>`).join('')}</tr>`;
    const rows = groupsSorted.map(g => {
      const cells = attrs.map(a => {
        const s = shares[g][a];
        const delta = s - baseline;
        const intensity = Math.min(1, Math.abs(delta) / maxAbsDelta);
        const bg = delta >= 0
          ? `rgba(5, 150, 105, ${0.08 + intensity * 0.36})`
          : `rgba(220, 38, 38, ${0.07 + intensity * 0.28})`;
        return `
          <td class="heatCell" style="background:${bg}">
            <div class="heatCell__value">${(s*100).toFixed(1)}%</div>
            <div class="heatCell__delta">${delta >= 0 ? '+' : '−'}${Math.abs(delta*100).toFixed(1)} pts</div>
          </td>`;
      }).join('');
      return `
        <tr>
          <td class="heatRowLabel">
            <div class="heatRowLabel__main">${escapeHtml(g)} <span class="muted small">(${groupCounts[g]||0})</span></div>
            <div class="heatRowLabel__sub">Top pattern: ${escapeHtml(topSkills[g] || '—')}</div>
          </td>
          ${cells}
        </tr>`;
    }).join('');

    return {
      html: `
        <div class="card" style="margin-top:14px">
          <div class="hstack" style="justify-content:space-between; align-items:flex-start">
            <div>
              <div style="font-weight:900">${escapeHtml(label)} capability heatmap</div>
              <div class="muted small" style="margin-top:6px">Green cells are above the even mix. Rose cells are underweight. Each cell shows capital share and its delta versus the even baseline.</div>
            </div>
            <div class="heatLegend">
              <span class="heatLegend__chip heatLegend__chip--pos">Above baseline</span>
              <span class="heatLegend__chip heatLegend__chip--neg">Below baseline</span>
            </div>
          </div>
          <table class="table heatmapTable heatmapTable--strong" style="margin-top:12px">${header}${rows}</table>
        </div>
      `
    };
  }

  function wireInsightsDrill(){
    $$('.attrRow').forEach(row => {
      row.addEventListener('click', () => {
        const attrId = row.getAttribute('data-attr');
        if(!attrId) return;
        openAttrDrill(attrId);
      });
    });
  }

  function openAttrDrill(attrId){
    const a = state.attributes.find(x => x.id === attrId);
    const { group, team, jobFamily } = (function(){
      const g = $('#insGroup') ? $('#insGroup').value : 'ALL';
      const t = $('#insTeam') ? $('#insTeam').value : 'All teams';
      const jf = $('#insJobFamily') ? $('#insJobFamily').value : 'All job families';
      return { group: g, team: t, jobFamily: jf };
    })();

    const emps = filterEmployees({ group, team, jobFamily });
    const rows = emps.map(e => {
      const rev = getReview(e.id);
      const pts = Number(rev.allocations[attrId]||0);
      const share = rev.totalPoints ? Math.round((pts/rev.totalPoints)*100) : 0;
      return {
        name: e.name,
        team: e.team,
        jobFamily: e.jobFamily,
        title: e.title,
        rating: getRatingLevel(rev.ratingLevelId)?.label || '—',
        status: rev.status,
        pts,
        share,
        tenureYears: e.tenureYears || 0
      };
    }).sort((x,y)=> y.pts - x.pts || y.share - x.share);

    const body = `
      <div class="vstack">
        <div class="help">
          <b>${escapeHtml(a ? a.name : attrId)}</b><br/>
          ${escapeHtml(a ? a.desc : '')}
        </div>
        <table class="table">
          <thead><tr><th>Employee</th><th>Team</th><th>Job family</th><th>Rating</th><th>Status</th><th>Tenure</th><th>Points</th><th>Share</th></tr></thead>
          <tbody>
            ${rows.map(r => `
              <tr>
                <td style="font-weight:900">${escapeHtml(r.name)}</td>
                <td class="muted small">${escapeHtml(r.team)} • ${escapeHtml(r.title)}</td>
                <td class="muted small">${escapeHtml(r.jobFamily||'—')}</td>
                <td>${escapeHtml(r.rating)}</td>
                <td>${statusBadge(r.status)}</td>
                <td style="font-family:var(--mono)">${r.tenureYears.toFixed(1)}y</td>
                <td style="font-family:var(--mono)">${r.pts}</td>
                <td style="font-family:var(--mono)">${r.share}%</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;

    openModal({ title: 'Skill detail', bodyHtml: body, footerHtml: `<button class="btn btn--primary" id="mOk" type="button">Done</button>` });
    $('#mOk').addEventListener('click', closeModal);
  }


  // ---------- Internal Mobility ----------
  function employeeScopeForMobility(){
    const u = getCurrentUser();
    if(!u) return state.users.employees.slice();
    if(u.role === 'HR' || u.role === 'LEADER') return state.users.employees.slice();
    return orgReportsOf(u.id);
  }

  function roleMatchScore(empId, job){
    const rev = getReview(empId);
    if(!rev) return 0;
    const alloc = rev.allocations || {};
    const skills = (job.topSkills || []).slice(0, state.constraints.maxStrengthsNonZero);
    if(!skills.length) return 0;

    const weights = skills.map((_, idx) => Math.max(1, skills.length - idx));
    const totalWeight = weights.reduce((s,x)=> s + x, 0) || 1;
    let weighted = 0;
    let coveredCount = 0;
    let strongCount = 0;

    skills.forEach((id, idx) => {
      const pts = Number(alloc[id]||0);
      if(pts > 0) coveredCount += 1;
      if(pts >= 4) strongCount += 1;

      let skillScore = 0;
      if(pts >= 5) skillScore = 1.0;
      else if(pts === 4) skillScore = 0.9;
      else if(pts === 3) skillScore = 0.74;
      else if(pts === 2) skillScore = 0.52;
      else if(pts === 1) skillScore = 0.24;

      weighted += skillScore * weights[idx];
    });

    let pct = (weighted / totalWeight) * 100;
    if(coveredCount === skills.length) pct += 6;
    else if(coveredCount >= Math.max(2, Math.ceil(skills.length * 0.6))) pct += 3;
    if(strongCount >= Math.min(2, skills.length)) pct += 8;
    if(skills.slice(0, 2).every(id => Number(alloc[id]||0) >= 4)) pct += 8;
    if(skills[0] && Number(alloc[skills[0]]||0) === 5) pct += 4;
    return clampInt(pct, 0, 100);
  }

  function matchLabel(pct){
    if(pct >= 88) return ['Excellent fit', 'badge badge--excellent'];
    if(pct >= 74) return ['Strong match', 'badge badge--strong'];
    if(pct >= 60) return ['Good match', 'badge badge--good'];
    if(pct >= 46) return ['Stretch', 'badge badge--warn'];
    return ['Emerging', 'badge'];
  }

  function scorePeopleForRole(job, emps){
    return emps.map(e => ({ emp: e, score: roleMatchScore(e.id, job) })).sort((a,b)=> b.score - a.score);
  }

  function viewMobility(query){
    const emps = employeeScopeForMobility();
    const jobs = (state.mobility && state.mobility.jobs) ? state.mobility.jobs.slice() : [];
    const mode = (query && query.get('mode')) ? query.get('mode') : 'employee';
    const jfSet = Array.from(new Set(jobs.map(j => j.jobFamily))).sort();
    const jf = (query && query.get('jf')) ? query.get('jf') : 'All';
    const jfOptions = ['All', ...jfSet].map(x => `<option value="${escapeHtml(x)}" ${x===jf?'selected':''}>${escapeHtml(x)}</option>`).join('');
    const filteredJobs = (jf === 'All') ? jobs : jobs.filter(j => j.jobFamily === jf);

    const empId = (query && query.get('emp')) ? query.get('emp') : (emps[0] ? emps[0].id : null);
    const selected = empId ? getEmployee(empId) : null;
    const rev = selected ? getReview(selected.id) : null;
    const jobId = (query && query.get('job')) ? query.get('job') : (filteredJobs[0] ? filteredJobs[0].id : null);
    const selectedJob = jobId ? filteredJobs.find(j => j.id === jobId) || jobs.find(j => j.id === jobId) : null;

    const right = `<button class="btn btn--primary" id="btnPostRole" type="button">+ Post role</button>`;

    return `
      ${pageHeader('Internal Mobility', 'View mobility from both sides: best roles for a person, or best people for a role. Hiring managers define roles by the top skills needed.', right)}

      <div class="card">
        <div class="segmentTabs">
          <button class="segmentTab ${mode==='employee'?'segmentTab--active':''}" data-mode="employee" type="button">Best roles for a person</button>
          <button class="segmentTab ${mode==='role'?'segmentTab--active':''}" data-mode="role" type="button">Best people for a role</button>
        </div>
      </div>

      ${mode === 'employee' ? mobilityEmployeeMode({ emps, filteredJobs, jfOptions, jf, empId, selected, rev }) : mobilityRoleMode({ emps, filteredJobs, jfOptions, jf, selectedJob, jobId })}
    `;
  }

  function mobilityEmployeeMode({ emps, filteredJobs, jfOptions, jf, empId, selected, rev }){
    const empOptions = emps.map(e => `<option value="${e.id}" ${e.id===empId?'selected':''}>${escapeHtml(e.name)} — ${escapeHtml(e.title)} (${escapeHtml(e.team)})</option>`).join('');
    const scored = selected ? filteredJobs.map(j => ({ job: j, score: roleMatchScore(selected.id, j) })).sort((a,b)=> b.score - a.score) : [];
    const topStrengths = rev ? topAttributesByPoints(rev.allocations).slice(0,3).map(attrName).join(', ') : '—';

    const rows = scored.slice(0, 15).map(({job, score}) => {
      const [lbl, cls] = matchLabel(score);
      const skills = (job.topSkills||[]).map(id => `<span class="chip chip--mini">${escapeHtml(attrName(id))}</span>`).join('');
      const overlap = (job.topSkills||[]).filter(id => Number((getReview(empId).allocations||{})[id]||0) >= 4).length;
      return `
        <tr class="jobRow" data-job="${job.id}" style="cursor:pointer">
          <td style="font-weight:900">${escapeHtml(job.title)}</td>
          <td class="muted small">${escapeHtml(job.jobFamily)} • ${escapeHtml(job.level)} • ${escapeHtml(job.location)}<br/><span class="muted2">Strong overlap: ${overlap}/${(job.topSkills||[]).length}</span></td>
          <td>${skills || '<span class="muted small">—</span>'}</td>
          <td style="text-align:right"><span class="${cls}">${escapeHtml(lbl)} • <span style="font-family:var(--mono)">${score}%</span></span></td>
        </tr>`;
    }).join('');

    return `
      <div class="card">
        <div class="grid2">
          <div>
            <label class="muted small">Employee</label>
            <select id="mobEmp">${empOptions || '<option value="">No employees</option>'}</select>
            <div class="muted small" style="margin-top:8px">Top strengths: <b>${escapeHtml(topStrengths)}</b></div>
          </div>
          <div>
            <label class="muted small">Role filter (job family)</label>
            <select id="mobJf">${jfOptions}</select>
            <div class="muted small" style="margin-top:8px">Showing <b>${filteredJobs.length}</b> roles.</div>
          </div>
        </div>
      </div>
      <div class="card">
        <div class="hstack" style="justify-content:space-between">
          <div>
            <div style="font-weight:900">Recommended roles</div>
            <div class="muted small" style="margin-top:6px">Matching favors strong signals (4s and 5s) across multiple required skills, not just one spike.</div>
          </div>
          <div class="muted small">Click a role to view details.</div>
        </div>
        <table class="table" style="margin-top:12px">
          <thead><tr><th>Role</th><th>Details</th><th>Top skills requested</th><th style="text-align:right">Match</th></tr></thead>
          <tbody>${rows || `<tr><td colspan="4" class="muted">No roles found.</td></tr>`}</tbody>
        </table>
      </div>`;
  }

  function mobilityRoleMode({ emps, filteredJobs, jfOptions, jf, selectedJob, jobId }){
    const jobOptions = filteredJobs.map(j => `<option value="${j.id}" ${j.id===jobId?'selected':''}>${escapeHtml(j.title)} — ${escapeHtml(j.jobFamily)} (${escapeHtml(j.level)})</option>`).join('');
    const ranked = selectedJob ? scorePeopleForRole(selectedJob, emps).slice(0, 20) : [];
    const roleSkills = (selectedJob?.topSkills || []).map(id => `<span class="chip chip--mini">${escapeHtml(attrName(id))}</span>`).join('');

    return `
      <div class="card">
        <div class="grid2">
          <div>
            <label class="muted small">Role filter (job family)</label>
            <select id="mobJf">${jfOptions}</select>
            <div class="muted small" style="margin-top:8px">Showing <b>${filteredJobs.length}</b> roles.</div>
          </div>
          <div>
            <label class="muted small">Role</label>
            <select id="mobRole">${jobOptions || '<option value="">No roles</option>'}</select>
            <div class="muted small" style="margin-top:8px">Top skills: <b>${roleSkills || '—'}</b></div>
          </div>
        </div>
      </div>

      ${selectedJob ? `
      <div class="card card--flat">
        <div class="hstack" style="justify-content:space-between; align-items:flex-start">
          <div>
            <div style="font-weight:900">${escapeHtml(selectedJob.title)}</div>
            <div class="muted small" style="margin-top:6px">${escapeHtml(selectedJob.jobFamily)} • ${escapeHtml(selectedJob.level)} • ${escapeHtml(selectedJob.location)}</div>
          </div>
          <button class="btn" type="button" id="mobOpenRoleDetail">View role description</button>
        </div>
      </div>` : ''}

      <div class="card">
        <div class="hstack" style="justify-content:space-between">
          <div>
            <div style="font-weight:900">Best-fit internal candidates</div>
            <div class="muted small" style="margin-top:6px">This flips the lens: instead of roles for one person, it ranks the people most aligned to this role’s required strengths.</div>
          </div>
          <div class="muted small">Scope: ${escapeHtml(getCurrentUser()?.role === 'HR' ? 'Company' : 'My organization')}</div>
        </div>
        <table class="table" style="margin-top:12px">
          <thead><tr><th>Person</th><th>Org context</th><th>Top strengths</th><th>Archetype</th><th style="text-align:right">Fit</th></tr></thead>
          <tbody>
            ${ranked.map(({emp, score}) => {
              const [lbl, cls] = matchLabel(score);
              const tops = topAttributesByPoints(getReview(emp.id).allocations).slice(0,3).map(id => `<span class="chip chip--mini">${escapeHtml(attrName(id))}</span>`).join('');
              const arch = computeEmployeeArchetype(emp);
              return `
                <tr class="candidateRow" data-emp="${emp.id}" data-job="${selectedJob.id}" style="cursor:pointer">
                  <td style="font-weight:900">${escapeHtml(emp.name)}</td>
                  <td class="muted small">${escapeHtml(emp.team)} • ${escapeHtml(emp.title)}<br/><span class="muted2">${emp.tenureYears?.toFixed(1) || '—'} years • ${escapeHtml(getRatingLevel(getReview(emp.id).ratingLevelId)?.label || '—')}</span></td>
                  <td>${tops}</td>
                  <td><span class="badge">${escapeHtml(arch.name)}</span></td>
                  <td style="text-align:right"><span class="${cls}">${escapeHtml(lbl)} • <span style="font-family:var(--mono)">${score}%</span></span></td>
                </tr>`;
            }).join('') || `<tr><td colspan="5" class="muted">No candidates found.</td></tr>`}
          </tbody>
        </table>
      </div>`;
  }

  function wireMobility(query){
    $$('.segmentTab').forEach(btn => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.mode || 'employee';
        const params = new URLSearchParams();
        params.set('mode', mode);
        location.hash = '#/mobility?' + params.toString();
      });
    });

    const empSel = $('#mobEmp');
    const jfSel = $('#mobJf');
    const roleSel = $('#mobRole');

    function updateHash(){
      const params = new URLSearchParams();
      const mode = $$('.segmentTab.segmentTab--active')[0]?.dataset.mode || (roleSel ? 'role' : 'employee');
      params.set('mode', mode);
      if(empSel && empSel.value) params.set('emp', empSel.value);
      if(jfSel && jfSel.value && jfSel.value !== 'All') params.set('jf', jfSel.value);
      if(roleSel && roleSel.value) params.set('job', roleSel.value);
      location.hash = '#/mobility?' + params.toString();
    }

    if(empSel) empSel.addEventListener('change', updateHash);
    if(jfSel) jfSel.addEventListener('change', updateHash);
    if(roleSel) roleSel.addEventListener('change', updateHash);

    $$('.jobRow').forEach(r => r.addEventListener('click', () => openRoleDetail(r.dataset.job)));
    const roleBtn = $('#mobOpenRoleDetail');
    if(roleBtn && roleSel) roleBtn.addEventListener('click', () => openRoleDetail(roleSel.value));

    $$('.candidateRow').forEach(r => {
      r.addEventListener('click', () => openCandidateFitDetail(r.dataset.emp, r.dataset.job));
    });

    const postBtn = $('#btnPostRole');
    if(postBtn) postBtn.addEventListener('click', () => openPostRoleModal());
  }

  function openCandidateFitDetail(empId, jobId){
    const emp = getEmployee(empId);
    const job = (state.mobility?.jobs || []).find(j => j.id === jobId);
    if(!emp || !job) return;
    const rev = getReview(emp.id);
    const arch = computeEmployeeArchetype(emp);
    const score = roleMatchScore(emp.id, job);
    const list = (job.topSkills || []).map(id => {
      const pts = Number(rev.allocations[id] || 0);
      return `<tr><td>${escapeHtml(attrName(id))}</td><td style="font-family:var(--mono)">${pts}/5</td><td>${pts >= 4 ? '<span class="badge badge--ok">Strong</span>' : pts >= 2 ? '<span class="badge">Developing</span>' : '<span class="badge badge--warn">Thin</span>'}</td></tr>`;
    }).join('');

    const body = `
      <div class="vstack">
        <div class="help"><b>${escapeHtml(emp.name)}</b> for <b>${escapeHtml(job.title)}</b><br/>${escapeHtml(arch.name)} • ${escapeHtml(job.jobFamily)} • ${score}% match</div>
        <table class="table"><thead><tr><th>Required skill</th><th>Employee signal</th><th>Read</th></tr></thead><tbody>${list}</tbody></table>
        <div class="card card--flat">
          <div style="font-weight:900">Why this person shows up</div>
          <div class="muted small" style="margin-top:8px">${escapeHtml(arch.rationale)} ${escapeHtml(arch.recommendation)}</div>
        </div>
      </div>`;
    openModal({ title: 'Candidate fit detail', bodyHtml: body, footerHtml: `<button class="btn btn--primary" id="mOk" type="button">Done</button>` });
    $('#mOk').addEventListener('click', closeModal);
  }

  function openRoleDetail(jobId){
    const jobs = (state.mobility && state.mobility.jobs) ? state.mobility.jobs : [];
    const job = jobs.find(j => j.id === jobId);
    if(!job) return;

    const skills = (job.topSkills||[]).map(id => `<li>${escapeHtml(attrName(id))}</li>`).join('');
    const mgr = getEmployee(job.hiringManagerId)?.name || '—';

    const body = `
      <div class="vstack">
        <div class="help">
          <b>${escapeHtml(job.title)}</b><br/>
          <span class="muted small">${escapeHtml(job.jobFamily)} • ${escapeHtml(job.level)} • ${escapeHtml(job.location)} • Hiring manager: ${escapeHtml(mgr)}</span>
        </div>
        <div class="card card--flat">
          <div class="muted small" style="font-weight:900">Top skills requested</div>
          <ul style="margin:8px 0 0 18px">${skills || '<li class="muted">—</li>'}</ul>
          <div class="muted small" style="margin-top:10px">Matching favors strong signals across multiple required skills, then rewards full profile coverage.</div>
        </div>
        <div class="muted small" style="line-height:1.6">${job.description || ''}</div>
      </div>
    `;
    openModal({ title: 'Role details', bodyHtml: body, footerHtml: `<button class="btn btn--primary" id="mOk" type="button">Done</button>` });
    $('#mOk').addEventListener('click', closeModal);
  }

  function openPostRoleModal(){
    const u = getCurrentUser();
    const attrs = state.attributes;
    const jfOptions = ['Strategy','Product','Sales','Engineering','Client Services','Marketing','Finance','Operations','People','Design','Data']
      .map(x => `<option value="${escapeHtml(x)}">${escapeHtml(x)}</option>`).join('');

    const body = `
      <div class="vstack">
        <div class="help">Post an internal role. Hiring managers must select the <b>top skills</b> needed to succeed.</div>
        <div class="grid2">
          <div><label class="muted small">Role title</label><input id="jobTitle" class="input" placeholder="e.g., Senior Product Manager — Growth"/></div>
          <div><label class="muted small">Job family</label><select id="jobFamily">${jfOptions}</select></div>
        </div>
        <div class="grid2" style="margin-top:10px">
          <div><label class="muted small">Level</label><input id="jobLevel" class="input" placeholder="e.g., L4"/></div>
          <div><label class="muted small">Location</label><input id="jobLoc" class="input" placeholder="e.g., NYC / Remote"/></div>
        </div>
        <div style="margin-top:10px"><label class="muted small">Summary</label><input id="jobSummary" class="input" placeholder="One-line overview"/></div>
        <div style="margin-top:10px">
          <label class="muted small">Top skills required (pick 3–5)</label>
          <div class="chips" id="jobSkillChips">${attrs.map(a => `<button class="chip" type="button" data-skill="${a.id}">${escapeHtml(a.name)}</button>`).join('')}</div>
          <div class="muted small" style="margin-top:6px">Selected: <span id="jobSkillCount">0</span> / ${state.constraints.maxStrengthsNonZero}</div>
        </div>
        <div style="margin-top:10px"><label class="muted small">Description (optional)</label><textarea id="jobDesc" placeholder="Describe responsibilities, impact, and success measures."></textarea></div>
      </div>`;

    const footer = `<button class="btn" id="jobCancel" type="button">Cancel</button><button class="btn btn--primary" id="jobSave" type="button">Post role</button>`;
    openModal({ title: 'Post a role', bodyHtml: body, footerHtml: footer });

    const selected = new Set();
    function updateCount(){ const c = $('#jobSkillCount'); if(c) c.textContent = String(selected.size); }
    $$('#jobSkillChips .chip').forEach(ch => {
      ch.addEventListener('click', () => {
        const id = ch.dataset.skill;
        if(!id) return;
        if(selected.has(id)){ selected.delete(id); ch.classList.remove('chip--active'); }
        else {
          if(selected.size >= state.constraints.maxStrengthsNonZero){ showToast(`Select at most ${state.constraints.maxStrengthsNonZero} skills.`); return; }
          selected.add(id); ch.classList.add('chip--active');
        }
        updateCount();
      });
    });

    $('#jobCancel').addEventListener('click', closeModal);
    $('#jobSave').addEventListener('click', () => {
      const title = ($('#jobTitle').value || '').trim();
      const jobFamily = $('#jobFamily').value;
      const level = ($('#jobLevel').value || '').trim() || 'L4';
      const location = ($('#jobLoc').value || '').trim() || 'NYC / Remote';
      const summary = ($('#jobSummary').value || '').trim();
      const desc = ($('#jobDesc').value || '').trim();
      if(!title){ showToast('Please add a role title.'); return; }
      if(selected.size < 3){ showToast('Select at least 3 top skills.'); return; }

      const job = {
        id: 'job_' + Math.random().toString(36).slice(2,9),
        title,
        jobFamily,
        team: jobFamily,
        level,
        location,
        hiringManagerId: u ? u.id : null,
        topSkills: Array.from(selected),
        summary,
        description: desc ? escapeHtml(desc).replace(/\n/g,'<br/>') : '',
        postedAt: new Date().toISOString()
      };
      state.mobility = state.mobility || { jobs: [] };
      state.mobility.jobs.unshift(job);
      saveState();
      closeModal();
      showToast('Role posted.');
      render();
    });

    updateCount();
  }

  // ---------- Employee Archetypes ----------
  function archetypeCatalog(){
    return {
      'Emerging Leaders': { desc: 'Showing strong people-leadership signals earlier than tenure would normally suggest.', color: '#7c3aed' },
      'Subject Matter Experts': { desc: 'Highly technical or domain-deep contributors with concentrated expertise.', color: '#2563eb' },
      'Customer Growth Catalysts': { desc: 'Win through customer judgment, influence, and externally-facing execution.', color: '#ea580c' },
      'Scaled Operators': { desc: 'Build repeatability, process discipline, and dependable execution.', color: '#0f766e' },
      'Strategic Connectors': { desc: 'Translate analysis into action across functions and stakeholders.', color: '#0891b2' },
      'Adaptive Builders': { desc: 'Excel in change, reinvention, and building new muscle quickly.', color: '#16a34a' },
    };
  }

  function computeEmployeeArchetype(emp){
    const rev = getReview(emp.id);
    const alloc = rev.allocations || {};
    const rating = ratingOrder(rev.ratingLevelId);
    const tenure = emp.tenureYears || 0;
    const text = [rev.managerSummary || '', ...(rev.evidence||[]).map(e => `${e.title} ${e.actions} ${e.impact}`)].join(' ').toLowerCase();
    const top = topAttributesByPoints(alloc);
    const current = id => Number(alloc[id] || 0);
    const scores = {
      'Emerging Leaders': current('leadership')*2.1 + current('influence')*1.6 + current('collaboration')*1.3 + (rating >= 4 ? 2.5 : 0) + (tenure >= 1.5 && tenure <= 5.5 ? 1.6 : 0) + (/coach|direction|ownership|stakeholder/.test(text) ? 1.4 : 0),
      'Subject Matter Experts': current('analytical')*1.8 + current('improvement')*1.5 + current('execution')*1.2 + (tenure >= 3 ? 1.0 : 0) + (current('leadership') <= 2 ? 0.7 : 0) + (/platform|quality|architecture|analysis|model/.test(text) ? 1.2 : 0),
      'Customer Growth Catalysts': current('customer')*2.0 + current('influence')*1.5 + current('collaboration')*1.1 + (/client|customer|retention|pipeline|deal/.test(text) ? 1.2 : 0) + ((emp.jobFamily === 'Sales' || emp.jobFamily === 'Client Services' || emp.jobFamily === 'Marketing') ? 1.1 : 0),
      'Scaled Operators': current('execution')*1.8 + current('improvement')*1.4 + current('collaboration')*1.0 + (tenure >= 2.5 ? 0.8 : 0) + (/cadence|process|predictability|delivery/.test(text) ? 1.2 : 0),
      'Strategic Connectors': current('analytical')*1.3 + current('influence')*1.5 + current('collaboration')*1.2 + current('leadership')*0.8 + (/decision|tradeoff|recommendation|market/.test(text) ? 1.2 : 0),
      'Adaptive Builders': current('adaptability')*1.8 + current('improvement')*1.4 + current('execution')*1.1 + (emp.trajectory === 'accelerating' ? 1.2 : 0) + (/change|learned|shift|new/.test(text) ? 1.2 : 0),
    };
    const ranked = Object.entries(scores).sort((a,b)=> b[1] - a[1]);
    const [name, score] = ranked[0];
    const runnerUp = ranked[1] ? ranked[1][1] : 0;
    const confidence = clampInt(58 + ((score - runnerUp) * 7), 62, 95);
    const topSkillsText = top.slice(0,3).map(attrName).join(', ');
    const recommendationMap = {
      'Emerging Leaders': 'Best used in stretch leadership assignments, mentoring, and cross-functional initiatives.',
      'Subject Matter Experts': 'Best used in principal-IC tracks, complex problem solving, and mentoring on craft.',
      'Customer Growth Catalysts': 'Best used in revenue, strategic accounts, and customer-facing growth roles.',
      'Scaled Operators': 'Best used in operating cadence, program delivery, and process design.',
      'Strategic Connectors': 'Best used in product strategy, biz ops, and roles requiring translation across teams.',
      'Adaptive Builders': 'Best used in new ventures, turnarounds, and ambiguous problem spaces.',
    };
    return {
      name,
      confidence,
      rationale: `Top strength signals: ${topSkillsText || '—'}. Tenure: ${tenure.toFixed(1)} years. Review language suggests ${emp.commentTone}.`,
      recommendation: recommendationMap[name],
      color: archetypeCatalog()[name]?.color || '#64748b'
    };
  }

  function viewArchetypes(query){
    const u = getCurrentUser();
    const base = (u && u.role === 'HR') ? state.users.employees.slice() : (u ? orgReportsOf(u.id) : state.users.employees.slice());
    const teams = Array.from(new Set(base.map(e => e.team))).sort();
    const jobFamilies = Array.from(new Set(base.map(e => e.jobFamily))).sort();
    const team = (query && query.get('team')) ? query.get('team') : 'All teams';
    const jf = (query && query.get('jf')) ? query.get('jf') : 'All job families';
    const archFilter = (query && query.get('arch')) ? query.get('arch') : 'All archetypes';

    let emps = base.slice();
    if(team !== 'All teams') emps = emps.filter(e => e.team === team);
    if(jf !== 'All job families') emps = emps.filter(e => e.jobFamily === jf);

    const rows = emps.map(emp => ({ emp, arch: computeEmployeeArchetype(emp), review: getReview(emp.id) }));
    const counts = {};
    rows.forEach(r => { counts[r.arch.name] = (counts[r.arch.name]||0) + 1; });

    const catalog = archetypeCatalog();
    const archNames = Object.keys(catalog);
    const filteredRows = archFilter === 'All archetypes' ? rows : rows.filter(r => r.arch.name === archFilter);
    const topCards = archNames.map(name => `
      <button class="archetypeCard ${archFilter===name?'archetypeCard--active':''}" data-arch="${escapeHtml(name)}" type="button" style="--arch:${catalog[name].color}">
        <div class="archetypeCard__name">${escapeHtml(name)}</div>
        <div class="archetypeCard__count">${counts[name] || 0}</div>
        <div class="archetypeCard__desc">${escapeHtml(catalog[name].desc)}</div>
      </button>`).join('');

    return `
      ${pageHeader('Employee Archetypes', 'A demo “AI-derived” view that blends strength allocations, review language, tenure, and trajectory to group people into useful talent archetypes.')}
      <div class="card">
        <div class="filtersRow">
          <div class="filterField"><label class="muted small">Team</label><select id="archTeam"><option>All teams</option>${teams.map(t => `<option ${t===team?'selected':''}>${escapeHtml(t)}</option>`).join('')}</select></div>
          <div class="filterField"><label class="muted small">Job family</label><select id="archJf"><option>All job families</option>${jobFamilies.map(t => `<option ${t===jf?'selected':''}>${escapeHtml(t)}</option>`).join('')}</select></div>
          <div class="filterField"><label class="muted small">Archetype</label><select id="archSelect"><option>All archetypes</option>${archNames.map(n => `<option ${n===archFilter?'selected':''}>${escapeHtml(n)}</option>`).join('')}</select></div>
        </div>
      </div>

      <div class="archetypeGrid" style="margin-top:14px">${topCards}</div>

      <div class="card" style="margin-top:14px">
        <div class="hstack" style="justify-content:space-between">
          <div>
            <div style="font-weight:900">People in this cut</div>
            <div class="muted small" style="margin-top:6px">Sorted by confidence so it is obvious which archetypes are strongest and cleanest.</div>
          </div>
          <div class="muted small">${filteredRows.length} people</div>
        </div>
        <table class="table" style="margin-top:12px">
          <thead><tr><th>Person</th><th>Archetype</th><th>Rationale</th><th>Top strengths</th><th>Recommendation</th></tr></thead>
          <tbody>
            ${filteredRows.sort((a,b)=> b.arch.confidence - a.arch.confidence).map(({emp, arch, review}) => `
              <tr class="archPersonRow" data-emp="${emp.id}" style="cursor:pointer">
                <td style="font-weight:900">${escapeHtml(emp.name)}<br/><span class="muted small">${escapeHtml(emp.team)} • ${escapeHtml(emp.title)} • ${emp.tenureYears.toFixed(1)}y</span></td>
                <td><span class="badge">${escapeHtml(arch.name)}</span><br/><span class="muted small">Confidence ${arch.confidence}%</span></td>
                <td class="muted small">${escapeHtml(arch.rationale)}</td>
                <td>${topAttributesByPoints(review.allocations).slice(0,3).map(id => `<span class="chip chip--mini">${escapeHtml(attrName(id))}</span>`).join('')}</td>
                <td class="muted small">${escapeHtml(arch.recommendation)}</td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>`;
  }

  function wireArchetypes(query){
    const teamSel = $('#archTeam');
    const jfSel = $('#archJf');
    const archSel = $('#archSelect');
    function update(){
      const params = new URLSearchParams();
      if(teamSel && teamSel.value !== 'All teams') params.set('team', teamSel.value);
      if(jfSel && jfSel.value !== 'All job families') params.set('jf', jfSel.value);
      if(archSel && archSel.value !== 'All archetypes') params.set('arch', archSel.value);
      location.hash = '#/archetypes' + (params.toString() ? `?${params.toString()}` : '');
    }
    if(teamSel) teamSel.addEventListener('change', update);
    if(jfSel) jfSel.addEventListener('change', update);
    if(archSel) archSel.addEventListener('change', update);
    $$('.archetypeCard').forEach(btn => btn.addEventListener('click', () => {
      const params = new URLSearchParams();
      const arch = btn.dataset.arch;
      if(arch) params.set('arch', arch);
      location.hash = '#/archetypes?' + params.toString();
    }));
    $$('.archPersonRow').forEach(row => row.addEventListener('click', () => openArchetypeDetail(row.dataset.emp)));
  }

  function openArchetypeDetail(empId){
    const emp = getEmployee(empId); if(!emp) return;
    const arch = computeEmployeeArchetype(emp);
    const rev = getReview(emp.id);
    const prev = rev.previous;
    const body = `
      <div class="vstack">
        <div class="help"><b>${escapeHtml(emp.name)}</b><br/>${escapeHtml(arch.name)} • Confidence ${arch.confidence}% • ${emp.tenureYears.toFixed(1)} years at company</div>
        <div class="card card--flat">
          <div class="muted small" style="font-weight:900">AI rationale</div>
          <div class="muted small" style="margin-top:8px">${escapeHtml(arch.rationale)} ${escapeHtml(arch.recommendation)}</div>
        </div>
        <div class="grid2">
          <div class="card card--flat">
            <div class="muted small" style="font-weight:900">Current cycle strengths</div>
            <div style="margin-top:8px">${topAttributesByPoints(rev.allocations).map(id => `<span class="chip chip--mini">${escapeHtml(attrName(id))}</span>`).join('')}</div>
          </div>
          <div class="card card--flat">
            <div class="muted small" style="font-weight:900">Trajectory</div>
            <div class="muted small" style="margin-top:8px">Previous cycle: ${escapeHtml(getRatingLevel(prev.ratingLevelId)?.label || '—')} • Current cycle: ${escapeHtml(getRatingLevel(rev.ratingLevelId)?.label || '—')} • ${escapeHtml(emp.trajectory)}</div>
          </div>
        </div>
      </div>`;
    openModal({ title: 'Archetype detail', bodyHtml: body, footerHtml: `<button class="btn btn--primary" id="mOk" type="button">Done</button>` });
    $('#mOk').addEventListener('click', closeModal);
  }

  // ---------- Ask AI ----------
  const SAMPLE_AI_QUESTIONS = [
    'I want to build a new AI division at the firm. Do I have the right talent?',
    'Where are my biggest leadership gaps across the organization?',
    'Which teams are strongest in client-facing talent, and where are we thin on analytical depth?',
    'Who should I consider for internal mobility into product leadership roles?'
  ];

  function rankEmployeesBySkills(skillIds, base){
    const emps = base || state.users.employees.slice();
    return emps.map(emp => {
      const rev = getReview(emp.id);
      const score = skillIds.reduce((s,id,idx) => s + (Number(rev.allocations[id]||0) * (skillIds.length - idx)), 0);
      return { emp, score, review: rev };
    }).sort((a,b)=> b.score - a.score);
  }

  function answerAiQuestion(question){
    const q = (question || '').toLowerCase();
    const base = employeeScopeForMobility();
    if(!q.trim()){
      return { title: 'Try a question', html: `<div class="muted small">Use one of the sample prompts to see the demo respond with a narrative backed by the seeded data.</div>` };
    }

    if(q.includes('ai division') || (q.includes('ai') && q.includes('talent'))){
      const ranked = rankEmployeesBySkills(['analytical','improvement','adaptability','leadership'], state.users.employees.slice()).slice(0,8);
      const dataDepth = state.users.employees.filter(e => ['Engineering','Data','Product','Strategy'].includes(e.jobFamily));
      const leadershipThin = computeInsightRows(state.users.employees).rows.find(r => r.id === 'leadership');
      return {
        title: 'AI division readiness',
        html: `
          <div class="aiAnswer__section"><b>Short answer:</b> You have a credible starting core, but it is strongest on technical and analytical depth and thinner on people-leadership density.</div>
          <div class="aiAnswer__section"><b>Best internal launch pool:</b> ${ranked.slice(0,5).map(x => `${x.emp.name} (${x.emp.title})`).join(', ')}.</div>
          <div class="aiAnswer__section"><b>What the org already has:</b> Strong analytical and improvement capital in Engineering, Data, Product, and Strategy. ${leadershipThin ? `Leadership strength capital sits at ${(leadershipThin.share*100).toFixed(1)}% of total, which suggests you can staff technical leads faster than people managers.` : ''}</div>
          <div class="aiAnswer__section"><b>Recommended shape:</b> Stand up a small hub with 2–3 technical experts, 1 product lead, 1 strategy/operator, and borrow customer-facing talent from Client Services or Sales for problem definition.</div>
          <div class="aiAnswer__section"><b>Immediate gap:</b> Dedicated AI product marketing / change management is still thin, so plan for a second wave of talent or targeted hiring.</div>
        `
      };
    }

    if(q.includes('leadership gap')){
      const teamRows = Array.from(new Set(state.users.employees.map(e => e.team))).map(team => {
        const emps = state.users.employees.filter(e => e.team === team);
        const row = computeInsightRows(emps).rows.find(r => r.id === 'leadership');
        return { team, share: row ? row.share : 0, elite: row ? row.elitePct : 0 };
      }).sort((a,b)=> a.share - b.share);
      return {
        title: 'Leadership gap analysis',
        html: `
          <div class="aiAnswer__section"><b>Biggest leadership gaps:</b> ${teamRows.slice(0,3).map(t => `${t.team} (${(t.share*100).toFixed(1)}% leadership capital, ${(t.elite*100).toFixed(0)}% 5-density)`).join(', ')}.</div>
          <div class="aiAnswer__section"><b>Interpretation:</b> These teams may have strong execution or customer talent, but fewer people already showing concentrated leadership signal. That makes succession and scale harder.</div>
          <div class="aiAnswer__section"><b>Suggested action:</b> Put stretch leadership assignments around cross-functional planning and mentoring into those teams rather than hiring managers immediately.</div>
        `
      };
    }

    if(q.includes('client-facing') || q.includes('analytical depth')){
      const teams = Array.from(new Set(state.users.employees.map(e => e.team))).map(team => {
        const emps = state.users.employees.filter(e => e.team === team);
        const rows = computeInsightRows(emps).rows;
        return {
          team,
          customer: rows.find(r => r.id === 'customer')?.share || 0,
          analytical: rows.find(r => r.id === 'analytical')?.share || 0,
        };
      });
      const clientHeavy = teams.slice().sort((a,b)=> (b.customer+b.analytical*0) - (a.customer+a.analytical*0)).slice(0,3);
      const thinAnalytical = teams.slice().sort((a,b)=> a.analytical - b.analytical).slice(0,3);
      return {
        title: 'Client-facing vs analytical readout',
        html: `
          <div class="aiAnswer__section"><b>Strongest client-facing teams:</b> ${clientHeavy.map(t => `${t.team} (${(t.customer*100).toFixed(1)}% customer capital)`).join(', ')}.</div>
          <div class="aiAnswer__section"><b>Thinnest analytical depth:</b> ${thinAnalytical.map(t => `${t.team} (${(t.analytical*100).toFixed(1)}% analytical capital)`).join(', ')}.</div>
          <div class="aiAnswer__section"><b>Interpretation:</b> This is where the demo is useful: the contrast between customer-heavy teams and analytically thinner teams is easier to see in the heatmap than in averages.</div>
        `
      };
    }

    if(q.includes('product leadership') || (q.includes('mobility') && q.includes('product'))){
      const productLeadershipRoles = (state.mobility?.jobs || []).filter(j => /product/i.test(j.title) || j.jobFamily === 'Product');
      const role = productLeadershipRoles.find(j => /manager/i.test(j.title) || /senior/i.test(j.title)) || productLeadershipRoles[0];
      const ranked = role ? scorePeopleForRole(role, state.users.employees.slice()).slice(0,6) : [];
      return {
        title: 'Internal mobility into product leadership',
        html: `
          <div class="aiAnswer__section"><b>Best-fit internal candidates:</b> ${ranked.map(x => `${x.emp.name} (${x.emp.title}, ${x.score}% fit)`).join(', ')}.</div>
          <div class="aiAnswer__section"><b>Why they rise:</b> They combine customer judgment, influence, and execution — and several also show emerging-leader archetype patterns.</div>
          <div class="aiAnswer__section"><b>Suggested next step:</b> Use a stretch assignment or deputy role before a full transfer if the candidate is still lighter on leadership or product craft.</div>
        `
      };
    }

    const summary = computeInsightRows(state.users.employees);
    return {
      title: 'General organizational readout',
      html: `
        <div class="aiAnswer__section"><b>Most concentrated skills:</b> ${summary.rows.slice(0,3).map(r => `${r.name} ${(r.share*100).toFixed(1)}%`).join(', ')}.</div>
        <div class="aiAnswer__section"><b>Most underweight skills:</b> ${summary.rows.slice().sort((a,b)=> a.delta - b.delta).slice(0,3).map(r => `${r.name} ${(r.share*100).toFixed(1)}%`).join(', ')}.</div>
        <div class="aiAnswer__section"><b>Try asking:</b> “Do I have the right talent for an AI division?”, “Where are leadership gaps?”, or “Who should move into product leadership?”</div>
      `
    };
  }

  function viewAiLab(query){
    const q = (query && query.get('q')) ? decodeURIComponent(query.get('q')) : SAMPLE_AI_QUESTIONS[0];
    const answer = answerAiQuestion(q);
    return `
      ${pageHeader('Ask AI', 'A demo layer that lets leadership interrogate the review and skill data in natural language. Use the sample prompts to show the power quickly.')}
      <div class="card">
        <div class="muted small" style="margin-bottom:10px">Great demo prompts</div>
        <div class="chips">
          ${SAMPLE_AI_QUESTIONS.map(x => `<button class="chip aiPromptChip" data-q="${escapeHtml(encodeURIComponent(x))}" type="button">${escapeHtml(x)}</button>`).join('')}
        </div>
        <div style="margin-top:14px">
          <label class="muted small">Ask a question</label>
          <textarea id="aiQuestion">${escapeHtml(q)}</textarea>
        </div>
        <div class="hstack" style="justify-content:flex-end; margin-top:12px">
          <button class="btn btn--primary" id="aiRun" type="button">Ask AI</button>
        </div>
      </div>

      <div class="card aiAnswer" style="margin-top:14px">
        <div class="aiAnswer__title">${escapeHtml(answer.title)}</div>
        <div class="muted small" style="margin-top:6px">Demo mode: responses are generated from the seeded review, allocation, archetype, and internal-mobility data.</div>
        <div class="aiAnswer__body" style="margin-top:14px">${answer.html}</div>
      </div>`;
  }

  function wireAiLab(query){
    const input = $('#aiQuestion');
    const run = $('#aiRun');
    function submit(){
      const val = (input && input.value || '').trim();
      const params = new URLSearchParams();
      if(val) params.set('q', encodeURIComponent(val));
      location.hash = '#/ai-lab' + (params.toString() ? `?${params.toString()}` : '');
    }
    if(run) run.addEventListener('click', submit);
    if(input) input.addEventListener('keydown', (e) => { if((e.metaKey || e.ctrlKey) && e.key === 'Enter') submit(); });
    $$('.aiPromptChip').forEach(ch => ch.addEventListener('click', () => {
      const q = ch.dataset.q ? decodeURIComponent(ch.dataset.q) : '';
      const params = new URLSearchParams();
      if(q) params.set('q', encodeURIComponent(q));
      location.hash = '#/ai-lab?' + params.toString();
    }));
  }

  // ---------- Admin ----------
  function viewAdmin(){
    const levelRows = state.ratingLevels
      .sort((a,b)=>a.order-b.order)
      .map(r => `
        <tr>
          <td style="font-weight:900">${escapeHtml(r.label)}</td>
          <td style="width:140px"><input class="input ratingPoints" data-rid="${r.id}" type="number" min="0" max="30" value="${r.points}"/></td>
          <td class="muted small">${escapeHtml(r.desc)}</td>
        </tr>
      `).join('');

    const c = state.constraints;

    return `
      ${pageHeader('Admin', 'Prototype settings. In a real enterprise system, these settings would be saved per cycle template and change-controlled.')}
      <div class="grid2">
        <div class="card">
          <div style="font-weight:900">Rating → point budgets</div>
          <div class="muted small" style="margin-top:6px">Small budgets keep the UX lightweight and make org-level totals readable.</div>
          <table class="table" style="margin-top:12px">
            <thead><tr><th>Rating</th><th>Points</th><th>Description</th></tr></thead>
            <tbody>${levelRows}</tbody>
          </table>
        </div>

        <div class="card">
          <div style="font-weight:900">Strength constraints</div>
          <div class="grid2" style="margin-top:12px">
            <div>
              <label class="muted small">Max strengths (non-zero)</label>
              <input class="input" id="maxStrengths" type="number" min="1" max="8" value="${c.maxStrengthsNonZero}"/>
            </div>
            <div>
              <label class="muted small">Max points per skill</label>
              <input class="input" id="maxPerSkill" type="number" min="1" max="10" value="${c.maxPointsPerSkill}"/>
            </div>
          </div>

          <div class="grid2" style="margin-top:12px">
            <div>
              <label class="muted small">Meets+ requires # of skills at 4+</label>
              <input class="input" id="meetsMin4" type="number" min="0" max="8" value="${c.meetsPlusMinFourCount}"/>
            </div>
            <div>
              <label class="muted small">Exceeds+ requires # of skills at 4+</label>
              <input class="input" id="exceedsMin4" type="number" min="0" max="8" value="${c.exceedsPlusMinFourCount}"/>
            </div>
          </div>

          <div class="grid2" style="margin-top:12px">
            <div>
              <label class="muted small">Max number of 5s</label>
              <input class="input" id="maxFives" type="number" min="0" max="8" value="${c.maxFiveCount}"/>
            </div>
            <div>
              <label class="muted small">Evidence required for top N strengths</label>
              <input class="input" id="eTopN" type="number" min="0" max="8" value="${c.evidenceRequiredTopN}"/>
            </div>
          </div>

          <div class="grid2" style="margin-top:12px">
            <div>
              <label class="muted small">Min evidence items per required skill</label>
              <input class="input" id="eMin" type="number" min="0" max="5" value="${c.evidenceMinPerAttr}"/>
            </div>
            <div>
              <label class="muted small">Growth focus max items</label>
              <input class="input" id="gfMax" type="number" min="1" max="4" value="${c.growthFocusMax}"/>
            </div>
          </div>

          <div class="hstack" style="justify-content:flex-end; margin-top:12px">
            <button class="btn btn--primary" id="saveAdmin" type="button">Save changes</button>
          </div>

          <div class="help" style="margin-top:12px">
            Recommended production defaults: max strengths 5, max per skill 5, Meets+ ≥1 at 4+, Exceeds+ ≥2 at 4+, max 2 fives.
          </div>
        </div>
      </div>
    `;
  }

  function wireAdmin(){
    $$('.ratingPoints').forEach(inp => {
      inp.addEventListener('input', () => {
        const rid = inp.dataset.rid;
        const lvl = state.ratingLevels.find(r => r.id === rid);
        if(!lvl) return;
        const v = Number(inp.value);
        if(!Number.isFinite(v)) return;
        lvl.points = Math.max(0, Math.round(v));
      });
    });

    $('#saveAdmin').addEventListener('click', () => {
      const c = state.constraints;

      c.maxStrengthsNonZero = clampInt(Number($('#maxStrengths').value), 1, 8);
      c.maxPointsPerSkill = clampInt(Number($('#maxPerSkill').value), 1, 10);
      c.meetsPlusMinFourCount = clampInt(Number($('#meetsMin4').value), 0, 8);
      c.exceedsPlusMinFourCount = clampInt(Number($('#exceedsMin4').value), 0, 8);
      c.maxFiveCount = clampInt(Number($('#maxFives').value), 0, 8);
      c.evidenceRequiredTopN = clampInt(Number($('#eTopN').value), 0, 8);
      c.evidenceMinPerAttr = clampInt(Number($('#eMin').value), 0, 5);
      c.growthFocusMax = clampInt(Number($('#gfMax').value), 1, 4);

      // Update each review budget from rating and clamp allocations
      state.users.employees.forEach(emp => {
        const rev = getReview(emp.id);
        const rating = getRatingLevel(rev.ratingLevelId);
        if(rating){
          rev.totalPoints = rating.points;
          clampAllocationToConstraints(rev);
        }
      });

      saveState();
      showToast('Admin settings saved.');
      render();
    });
  }

  // ---------- Not found ----------
  function notFound(){
    return `
      ${pageHeader('Not found', 'This route does not exist.')}
      <div class="card">
        <a class="btn btn--primary" href="#/my-team">Go to My Team</a>
      </div>
    `;
  }

  // ---------- Utils ----------
  function clamp(n, min, max){ return Math.max(min, Math.min(max, Number(n)||0)); }
  function clampInt(n, min, max){ return Math.max(min, Math.min(max, Math.round(Number(n)||0))); }

  // ---------- Global buttons ----------
  bind('#btnReset','click', () => {
    openModal({
      title: 'Reset demo data',
      bodyHtml: `<div class="help">This resets the prototype to the original demo state and clears local changes.</div>`,
      footerHtml: `<button class="btn" id="rCancel" type="button">Cancel</button><button class="btn btn--danger" id="rOk" type="button">Reset</button>`
    });
    $('#rCancel').addEventListener('click', closeModal);
    $('#rOk').addEventListener('click', () => {
      state = seedState();
      saveState();
      closeModal();
      render();
      showToast('Demo reset.');
    });
  });

  bind('#btnExport','click', exportCsv);

  // ---------- Router ----------
  window.addEventListener('hashchange', () => { try{ render(); } catch(err){ showFatal(err); } });

  // Initial render
  runSelfTests();
  try{ render(); window.__APP_BOOT_OK__ = true; document.documentElement.dataset.appReady = '1'; } catch(err){ showFatal(err); }


  // ===== v7 enhancements: job-family skills, pay review, cleaner insights =====
  function ensureExtendedNav(){
    const nav = document.querySelector('.nav');
    if(!nav) return;
    const desired = [
      { route:'/my-team', label:'My Team' },
      { route:'/my-reviews', label:'My Reviews' },
      { route:'/calibration', label:'Calibration' },
      { route:'/insights', label:'Org Insights' },
      { route:'/job-family-insights', label:'Job Family Insights' },
      { route:'/mobility', label:'Internal Mobility' },
      { route:'/archetypes', label:'Employee Archetypes' },
      { route:'/trajectory', label:'Trajectory Score' },
      { route:'/ai-lab', label:'Ask AI' },
      { route:'/pay-review', label:'Pay Review' },
      { route:'/admin', label:'Admin' }
    ];
    desired.forEach(item => {
      if(nav.querySelector(`[data-route="${item.route}"]`)) return;
      const a = document.createElement('a');
      a.className = 'nav__item';
      a.dataset.route = item.route;
      a.href = `#${item.route}`;
      a.innerHTML = '<span class="nav__dot" aria-hidden="true"></span> ' + item.label;
      nav.appendChild(a);
    });
    const byRoute = new Map(Array.from(nav.querySelectorAll('.nav__item')).map(el => [el.dataset.route, el]));
    desired.forEach(item => {
      const el = byRoute.get(item.route);
      if(el) nav.appendChild(el);
    });
  }

  function getJobSkillCatalog(jobFamily){
    return (state.jobFamilySkillCatalog && state.jobFamilySkillCatalog[jobFamily]) || [];
  }
  function jobSkillName(jobFamily, skillId){
    const row = getJobSkillCatalog(jobFamily).find(s => s.id === skillId);
    return row ? row.name : skillId;
  }
  function jobSkillDesc(jobFamily, skillId){
    const row = getJobSkillCatalog(jobFamily).find(s => s.id === skillId);
    return row ? row.desc : '';
  }
  function jobSkillColor(skillId, idx){
    const palette = ['#0f766e','#2563eb','#7c3aed','#ea580c','#0891b2','#be123c','#16a34a'];
    let hash = 0; String(skillId||'').split('').forEach(ch => hash = ((hash<<5)-hash)+ch.charCodeAt(0));
    const i = Number.isInteger(idx) ? idx : Math.abs(hash)%palette.length;
    return palette[i % palette.length];
  }
  function topJobSkillsByPoints(jobFamily, allocations){
    return Object.entries(allocations||{}).map(([id, pts]) => ({id, pts:Number(pts)||0}))
      .filter(x => x.pts > 0).sort((a,b)=> b.pts - a.pts).map(x => x.id);
  }
  function countJobAtLeast(alloc, threshold){
    return Object.values(alloc||{}).filter(v => (Number(v)||0) >= threshold).length;
  }
  function countJobNonZero(alloc){
    return Object.values(alloc||{}).filter(v => (Number(v)||0) > 0).length;
  }
  function normalizeJobDownToTotal(rev){
    const totalPts = Number(rev.jobTotalPoints)||0;
    const alloc = rev.jobAllocations || {};
    let allocated = totalAllocated(alloc);
    if(allocated <= totalPts) return;
    const entries = Object.entries(alloc).map(([id, pts]) => ({id, pts:Number(pts)||0})).sort((a,b)=> b.pts - a.pts);
    let extra = allocated - totalPts;
    for(const e of entries){
      if(extra <= 0) break;
      const reduce = Math.min(e.pts, extra);
      alloc[e.id] = e.pts - reduce;
      extra -= reduce;
    }
  }
  function clampJobAllocationToConstraints(rev, jobFamily){
    const maxPer = state.constraints.jobMaxPointsPerSkill || 3;
    const maxStrengths = state.constraints.jobMaxStrengthsNonZero || 3;
    const entries = getJobSkillCatalog(jobFamily);
    rev.jobAllocations = rev.jobAllocations || Object.fromEntries(entries.map(s => [s.id, 0]));
    entries.forEach(s => { rev.jobAllocations[s.id] = clampInt(Number(rev.jobAllocations[s.id]||0), 0, maxPer); });
    while(countJobNonZero(rev.jobAllocations) > maxStrengths){
      const lowest = Object.entries(rev.jobAllocations).map(([id, pts]) => ({id, pts:Number(pts)||0})).filter(x => x.pts > 0).sort((a,b)=> a.pts - b.pts)[0];
      if(!lowest) break;
      rev.jobAllocations[lowest.id] = 0;
    }
    normalizeJobDownToTotal(rev);
  }
  function adjustJobPoints(empId, skillId, delta){
    const emp = getEmployee(empId); if(!emp) return;
    const rev = getReview(empId);
    const alloc = rev.jobAllocations || (rev.jobAllocations = {});
    const totalPts = Number(rev.jobTotalPoints)||0;
    const maxPer = state.constraints.jobMaxPointsPerSkill || 3;
    const maxStrengths = state.constraints.jobMaxStrengthsNonZero || 3;
    const cur = Number(alloc[skillId]||0);
    let next = clampInt(cur + delta, 0, maxPer);
    if(delta > 0 && cur === 0 && next > 0 && countJobNonZero(alloc) >= maxStrengths){
      showToast(`Max ${maxStrengths} job-family skills. Reduce another to 0 first.`); return;
    }
    if(delta > 0 && totalAllocated(alloc) >= totalPts){
      const other = Object.entries(alloc).map(([id, pts]) => ({id, pts:Number(pts)||0})).filter(x => x.id !== skillId && x.pts > 0).sort((a,b)=> b.pts - a.pts)[0];
      if(!other){ showToast('No job-skill points available to reassign.'); return; }
      alloc[other.id] = other.pts - 1;
    }
    alloc[skillId] = next;
    clampJobAllocationToConstraints(rev, emp.jobFamily);
    saveState();
    render();
  }
  function autoFillRemainingJob(rev, jobFamily){
    const totalPts = Number(rev.jobTotalPoints)||0;
    const alloc = rev.jobAllocations || {};
    const maxPer = state.constraints.jobMaxPointsPerSkill || 3;
    const maxStrengths = state.constraints.jobMaxStrengthsNonZero || 3;
    let remaining = totalPts - totalAllocated(alloc);
    if(remaining <= 0) return;
    const ids = getJobSkillCatalog(jobFamily).map(s => s.id);
    for(const id of ids.filter(id => Number(alloc[id]||0)>0).sort((a,b)=> (alloc[b]||0)-(alloc[a]||0))){
      while(remaining > 0 && Number(alloc[id]||0) < maxPer){ alloc[id] = Number(alloc[id]||0)+1; remaining -= 1; }
    }
    for(const id of ids.filter(id => !(Number(alloc[id]||0)>0))){
      if(remaining <= 0 || countJobNonZero(alloc) >= maxStrengths) break;
      alloc[id] = 1; remaining -= 1;
      while(remaining > 0 && alloc[id] < Math.min(2,maxPer)){ alloc[id] += 1; remaining -= 1; }
    }
  }
  function buildGenericAllocTable(entries, alloc, labelFn){
    const rows = entries.map((entry, idx) => {
      const id = entry.id || entry;
      const label = labelFn ? labelFn(entry, idx) : (entry.name || id);
      return `<tr><td>${escapeHtml(label)}</td><td style="font-family:var(--mono)">${Number((alloc||{})[id]||0)}</td></tr>`;
    }).join('');
    return `<table class="table" style="margin-top:10px"><thead><tr><th>Skill</th><th>Points</th></tr></thead><tbody>${rows}</tbody></table>`;
  }
  function buildDeltaTable(prevAlloc, curAlloc, entries, labelFn){
    const rows = (entries || state.attributes).map((entry, idx) => {
      const id = entry.id || entry;
      const label = labelFn ? labelFn(entry, idx) : (entry.name || attrName(id));
      const p = Number((prevAlloc||{})[id]||0);
      const c = Number((curAlloc||{})[id]||0);
      const d = c - p;
      const sign = d > 0 ? '+' : '';
      const badge = d === 0 ? '' : (d > 0 ? '<span class="badge badge--ok">Up</span>' : '<span class="badge badge--warn">Down</span>');
      return `<tr><td style="font-weight:800">${escapeHtml(label)}</td><td style="font-family:var(--mono)">${p}</td><td style="font-family:var(--mono)">${c}</td><td style="font-family:var(--mono)">${sign}${d}</td><td style="text-align:right">${badge}</td></tr>`;
    }).join('');
    return `<table class="table" style="margin-top:10px"><thead><tr><th>Skill</th><th>Prior</th><th>Current</th><th>Δ</th><th></th></tr></thead><tbody>${rows}</tbody></table>`;
  }
  function jobSkillHint(rev, jobFamily){
    const totalPts = Number(rev.jobTotalPoints)||0;
    const alloc = rev.jobAllocations || {};
    const remaining = totalPts - totalAllocated(alloc);
    if(remaining > 0) return `Allocate ${remaining} more role-specific point(s).`;
    if(remaining < 0) return `Remove ${Math.abs(remaining)} role-specific point(s).`;
    if(countJobNonZero(alloc) > (state.constraints.jobMaxStrengthsNonZero||3)) return `Reduce selected role-specific skills.`;
    const rOrder = ratingOrder(rev.ratingLevelId);
    const atLeast3 = countJobAtLeast(alloc, 3);
    if(rOrder >= 4 && atLeast3 < (state.constraints.jobExceedsPlusMinThreeCount||2)) return `Exceeds+ should show at least ${state.constraints.jobExceedsPlusMinThreeCount||2} role-specific skills at 3.`;
    if(rOrder >= 3 && atLeast3 < (state.constraints.jobMeetsPlusMinThreeCount||1)) return `Meets+ should show at least ${state.constraints.jobMeetsPlusMinThreeCount||1} role-specific skill at 3.`;
    return 'Role-specific skill layer looks good.';
  }
  function validateReview(rev){
    const issues = [];
    const totalPts = Number(rev.totalPoints)||0;
    const alloc = rev.allocations || {};
    const allocated = totalAllocated(alloc);
    if(allocated !== totalPts) issues.push({ level:'danger', msg:`Allocate exactly ${totalPts} points (currently ${allocated}).` });
    if(nonzeroCount(alloc) > state.constraints.maxStrengthsNonZero) issues.push({ level:'danger', msg:`Select at most ${state.constraints.maxStrengthsNonZero} strengths.` });
    for(const [attrId, ptsRaw] of Object.entries(alloc)){
      const pts = Number(ptsRaw)||0;
      if(pts < 0) issues.push({ level:'danger', msg:'Negative points are not allowed.' });
      if(pts > state.constraints.maxPointsPerSkill) issues.push({ level:'danger', msg:`Max ${state.constraints.maxPointsPerSkill} points per skill (exceeded on "${attrName(attrId)}").` });
    }
    if(countEqual(alloc, 5) > state.constraints.maxFiveCount) issues.push({ level:'danger', msg:`At most ${state.constraints.maxFiveCount} skills may be a 5.` });
    const rOrder = ratingOrder(rev.ratingLevelId);
    const atLeast4 = countAtLeast(alloc, 4);
    if(rOrder >= 3 && atLeast4 < state.constraints.meetsPlusMinFourCount) issues.push({ level:'danger', msg:`For Meets+ ratings, assign at least ${state.constraints.meetsPlusMinFourCount} skill(s) at 4+.` });
    if(rOrder >= 4 && atLeast4 < state.constraints.exceedsPlusMinFourCount) issues.push({ level:'danger', msg:`For Exceeds+ ratings, assign at least ${state.constraints.exceedsPlusMinFourCount} skill(s) at 4+.` });
    const emp = getEmployee(rev.revieweeId);
    const family = emp ? emp.jobFamily : null;
    if(family){
      const jobAlloc = rev.jobAllocations || {};
      const jobTotal = Number(rev.jobTotalPoints)||0;
      if(totalAllocated(jobAlloc) !== jobTotal) issues.push({ level:'danger', msg:`Allocate exactly ${jobTotal} role-specific points.` });
      if(countJobNonZero(jobAlloc) > (state.constraints.jobMaxStrengthsNonZero||3)) issues.push({ level:'danger', msg:`Select at most ${state.constraints.jobMaxStrengthsNonZero||3} role-specific strengths.` });
      const atLeast3 = countJobAtLeast(jobAlloc, 3);
      if(rOrder >= 3 && atLeast3 < (state.constraints.jobMeetsPlusMinThreeCount||1)) issues.push({ level:'danger', msg:`For Meets+ ratings, assign at least ${state.constraints.jobMeetsPlusMinThreeCount||1} role-specific skill(s) at 3.` });
      if(rOrder >= 4 && atLeast3 < (state.constraints.jobExceedsPlusMinThreeCount||2)) issues.push({ level:'danger', msg:`For Exceeds+ ratings, assign at least ${state.constraints.jobExceedsPlusMinThreeCount||2} role-specific skill(s) at 3.` });
    }
    const requiredAttrs = topAttributesByPoints(alloc);
    const byAttrCount = {};
    (rev.evidence||[]).forEach(ev => { byAttrCount[ev.attributeId] = (byAttrCount[ev.attributeId]||0)+1; });
    requiredAttrs.forEach(attrId => {
      if((byAttrCount[attrId]||0) < state.constraints.evidenceMinPerAttr){
        issues.push({ level:'danger', msg:`Add at least ${state.constraints.evidenceMinPerAttr} evidence item(s) for "${attrName(attrId)}" (top strength).` });
      }
    });
    const gf = rev.growthFocus || [];
    if(gf.length < state.constraints.growthFocusMin) issues.push({ level:'danger', msg:`Select at least ${state.constraints.growthFocusMin} growth focus area.` });
    if(gf.length > state.constraints.growthFocusMax) issues.push({ level:'danger', msg:`Limit growth focus to ${state.constraints.growthFocusMax} items.` });
    return issues;
  }

  function step2Allocate(rev){
    const emp = getEmployee(rev.revieweeId) || state.users.employees.find(e => ('rev_' + e.id) === rev.id) || getCurrentUser();
    const totalPts = rev.totalPoints;
    const allocated = totalAllocated(rev.allocations);
    const remaining = totalPts - allocated;
    const pct = totalPts ? Math.max(0, Math.min(100, Math.round(allocated/totalPts*100))) : 0;
    const rows = state.attributes.map(a => {
      const pts = Number(rev.allocations[a.id]||0);
      const plusDisabled = pts >= state.constraints.maxPointsPerSkill || (pts===0 && nonzeroCount(rev.allocations) >= state.constraints.maxStrengthsNonZero) || (pts===4 && countEqual(rev.allocations,5) >= state.constraints.maxFiveCount);
      return `<div class="allocRow" data-attr="${a.id}"><div><div class="allocRow__name">${escapeHtml(a.name)}<button class="iconbtn infoBtn" title="View definition and examples" data-attr="${a.id}" type="button">i</button></div><div class="muted small">${escapeHtml(a.desc)}</div></div><div class="pill"><button class="btnMinus" type="button" ${pts<=0?'disabled':''}>−</button><div class="pill__num">${pts}</div><button class="btnPlus" type="button" ${plusDisabled?'disabled':''}>+</button></div><div class="muted small" style="text-align:right">${totalPts ? Math.round(pts/totalPts*100) : 0}%</div></div>`;
    }).join('');

    const familySkills = emp ? getJobSkillCatalog(emp.jobFamily) : [];
    const jobTotal = Number(rev.jobTotalPoints)||0;
    const jobAllocated = totalAllocated(rev.jobAllocations||{});
    const jobRemaining = jobTotal - jobAllocated;
    const jobPct = jobTotal ? Math.max(0, Math.min(100, Math.round(jobAllocated/jobTotal*100))) : 0;
    const jobRows = familySkills.map((s, idx) => {
      const pts = Number((rev.jobAllocations||{})[s.id]||0);
      const plusDisabled = pts >= (state.constraints.jobMaxPointsPerSkill||3) || (pts===0 && countJobNonZero(rev.jobAllocations) >= (state.constraints.jobMaxStrengthsNonZero||3));
      return `<div class="allocRow allocRow--secondary" data-job-skill="${s.id}"><div><div class="allocRow__name">${escapeHtml(s.name)}<button class="iconbtn jobInfoBtn" data-job-skill="${s.id}" type="button">i</button></div><div class="muted small">${escapeHtml(s.desc)}</div></div><div class="pill"><button class="jobBtnMinus" type="button" ${pts<=0?'disabled':''}>−</button><div class="pill__num">${pts}</div><button class="jobBtnPlus" type="button" ${plusDisabled?'disabled':''}>+</button></div><div class="muted small" style="text-align:right">${jobTotal ? Math.round(pts/jobTotal*100) : 0}%</div></div>`;
    }).join('');

    return `
      <div class="grid2">
        <div class="vstack">
          <div class="card card--flat">
            <div style="font-weight:900">Universal strengths</div>
            <div class="muted small" style="margin-top:6px">Allocate <b>${totalPts}</b> points across up to <b>${state.constraints.maxStrengthsNonZero}</b> universal skills. This is the enterprise-wide layer used in Org Insights.</div>
            <div class="kpiRow" style="margin-top:12px"><div class="kpiPill">Allocated: <code>${allocated}</code> / <code>${totalPts}</code></div><div class="kpiPill">Remaining: <code>${remaining}</code></div><div class="kpiPill">Strengths used: <code>${nonzeroCount(rev.allocations)}</code> / <code>${state.constraints.maxStrengthsNonZero}</code></div></div>
            <div class="progress" style="margin-top:12px"><div class="progress__bar" style="width:${pct}%"></div></div>
            <div class="help" style="margin-top:12px">${escapeHtml(allocationHint(rev))}</div>
            <div class="hstack" style="justify-content:space-between; margin-top:12px"><button class="btn" id="clearAlloc" type="button">Clear allocation</button><button class="btn" id="autoFill" type="button">Auto-fill remaining</button></div>
          </div>
          ${priorSummaryCard(rev.previous)}
        </div>
        <div class="vstack">${rows}</div>
      </div>

      <div class="card" style="margin-top:16px">
        <div class="hstack" style="justify-content:space-between; align-items:flex-start"><div><div style="font-weight:900">Job-family skills — ${escapeHtml(emp ? emp.jobFamily : 'Role-specific')}</div><div class="muted small" style="margin-top:6px">A second layer that highlights the role-specific muscle for this job family. Allocate <b>${jobTotal}</b> points across up to <b>${state.constraints.jobMaxStrengthsNonZero||3}</b> of the five family-specific skills.</div></div><div class="badge">${escapeHtml(emp ? emp.jobFamily : 'Role')} layer</div></div>
        <div class="kpiRow" style="margin-top:12px"><div class="kpiPill">Allocated: <code>${jobAllocated}</code> / <code>${jobTotal}</code></div><div class="kpiPill">Remaining: <code>${jobRemaining}</code></div><div class="kpiPill">Skills used: <code>${countJobNonZero(rev.jobAllocations)}</code> / <code>${state.constraints.jobMaxStrengthsNonZero||3}</code></div></div>
        <div class="progress progress--secondary" style="margin-top:12px"><div class="progress__bar" style="width:${jobPct}%"></div></div>
        <div class="help" style="margin-top:12px">${escapeHtml(jobSkillHint(rev, emp ? emp.jobFamily : ''))}</div>
        <div class="jobSkillGrid" style="margin-top:14px">${jobRows}</div>
        <div class="hstack" style="justify-content:space-between; margin-top:12px"><button class="btn" id="clearJobAlloc" type="button">Clear role-specific</button><button class="btn" id="autoFillJob" type="button">Auto-fill role-specific</button></div>
      </div>

      <div class="hstack" style="justify-content:space-between; margin-top: 14px"><button class="btn" id="backStep1" type="button">← Back</button><button class="btn btn--primary" id="goStep3" type="button">Next: Evidence & growth →</button></div>`;
  }

  function step4Preview(rev, emp){
    const rating = getRatingLevel(rev.ratingLevelId);
    const totalPts = rev.totalPoints;
    const alloc = rev.allocations || {};
    const familySkills = getJobSkillCatalog(emp.jobFamily);
    const jobAlloc = rev.jobAllocations || {};
    const requiredAttrs = topAttributesByPoints(alloc);
    const universalBars = state.attributes.map(a => {
      const pts = Number(alloc[a.id]||0); const pct = totalPts ? Math.round(pts/totalPts*100) : 0;
      return `<div class="bar"><div class="bar__label">${escapeHtml(a.name)}</div><div class="bar__track"><div class="bar__fill" style="width:${pct}%"></div></div><div class="bar__val">${pts}</div></div>`;
    }).join('');
    const jobBars = familySkills.map((s, idx) => {
      const pts = Number(jobAlloc[s.id]||0); const pct = rev.jobTotalPoints ? Math.round(pts/rev.jobTotalPoints*100) : 0;
      return `<div class="bar"><div class="bar__label">${escapeHtml(s.name)}</div><div class="bar__track"><div class="bar__fill" style="width:${pct}%; background:${jobSkillColor(s.id, idx)}"></div></div><div class="bar__val">${pts}</div></div>`;
    }).join('');
    const evidenceSummary = (rev.evidence||[]).filter(ev => requiredAttrs.includes(ev.attributeId)).map(ev => `<div class="card card--flat"><div style="font-weight:900">${escapeHtml(attrName(ev.attributeId))}: ${escapeHtml(ev.title||'Evidence')}</div><div class="muted small" style="margin-top:8px"><b>Situation:</b> ${escapeHtml(ev.situation||'')}</div><div class="muted small" style="margin-top:6px"><b>Actions:</b> ${escapeHtml(ev.actions||'')}</div><div class="muted small" style="margin-top:6px"><b>Impact:</b> ${escapeHtml(ev.impact||'')}</div></div>`).join('');
    const gf = (rev.growthFocus||[]).map(g => `• ${escapeHtml(g.label || attrName(g.attributeId))}${g.notes ? ` — <span class="muted small">${escapeHtml(g.notes)}</span>`:''}`).join('<br/>');
    const issues = validateReview(rev);
    const canSubmit = issues.length === 0;
    return `
      <div class="grid2">
        <div class="vstack">
          <div class="card card--flat"><div style="font-weight:900">Summary</div><div class="muted small" style="margin-top:8px">Employee</div><div style="font-weight:800">${escapeHtml(emp.name)} — ${escapeHtml(emp.title)} • ${escapeHtml(emp.team)}</div><div class="muted small" style="margin-top:10px">Overall rating</div><div style="font-weight:900">${escapeHtml(rating ? rating.label : '—')}</div><div class="muted small" style="margin-top:10px">Universal top strengths</div><div>${requiredAttrs.length ? requiredAttrs.map(attrName).join(', ') : '—'}</div><div class="muted small" style="margin-top:10px">Role-specific top strengths</div><div>${topJobSkillsByPoints(emp.jobFamily, jobAlloc).slice(0,3).map(id => escapeHtml(jobSkillName(emp.jobFamily, id))).join(', ') || '—'}</div><div style="margin-top:12px"><label class="muted small">Manager narrative (optional)</label><textarea id="managerSummary" placeholder="Optional narrative that ties together the cycle impact.">${escapeHtml(rev.managerSummary||'')}</textarea></div></div>
          <div class="card card--flat"><div style="font-weight:900">Growth focus</div><div class="muted small" style="margin-top:8px">${gf || '—'}</div>${rev.supportNeeded ? `<div class="muted small" style="margin-top:10px"><b>Support needed:</b> ${escapeHtml(rev.supportNeeded)}</div>` : ''}</div>
          <div class="card card--flat"><div style="font-weight:900">Universal skills — prior vs current</div>${buildDeltaTable(rev.previous ? rev.previous.allocations : {}, rev.allocations, state.attributes, (entry)=>entry.name)}</div>
          <div class="card card--flat"><div style="font-weight:900">Role-specific skills — prior vs current</div>${buildDeltaTable(rev.previous ? rev.previous.jobAllocations : {}, rev.jobAllocations || {}, familySkills, (entry)=>entry.name)}</div>
        </div>
        <div class="vstack">
          <div class="card card--flat"><div style="font-weight:900">Universal strength profile</div><div class="muted small" style="margin-top:6px">Where broad impact was most visible this cycle.</div><div class="barchart" style="margin-top:12px">${universalBars}</div></div>
          <div class="card card--flat"><div style="font-weight:900">Job-family strength profile</div><div class="muted small" style="margin-top:6px">How this person stands out inside the role itself.</div><div class="barchart" style="margin-top:12px">${jobBars}</div></div>
        </div>
      </div>
      <div class="card card--flat" style="margin-top:12px"><div style="font-weight:900">Evidence (top universal strengths)</div><div class="vstack" style="margin-top:10px">${evidenceSummary || `<div class="muted small">No evidence yet.</div>`}</div></div>
      <div class="hstack" style="justify-content:space-between; margin-top: 14px"><button class="btn" id="backStep3" type="button">← Back</button><div class="hstack"><button class="btn" id="saveDraft" type="button">Save</button><button class="btn btn--primary" id="submitReview" type="button" ${canSubmit ? '' : 'disabled'}>Submit review</button></div></div>
      ${!canSubmit ? `<div class="help" style="margin-top:12px">Submission is disabled until validation issues are resolved (universal + role-specific allocation + evidence + growth focus).</div>`:''}`;
  }

  function viewEmployee(empId){
    const emp = getEmployee(empId); if(!emp) return notFound();
    const rev = getReview(empId);
    const rating = getRatingLevel(rev.ratingLevelId);
    const totalPts = rev.totalPoints;
    const alloc = rev.allocations || {};
    const jobSkills = getJobSkillCatalog(emp.jobFamily);
    const jobAlloc = rev.jobAllocations || {};
    const bars = state.attributes.map(a => { const pts = Number(alloc[a.id]||0); const pct = totalPts ? Math.round(pts/totalPts*100) : 0; return `<div class="bar"><div class="bar__label">${escapeHtml(a.name)}</div><div class="bar__track"><div class="bar__fill" style="width:${pct}%"></div></div><div class="bar__val">${pts}</div></div>`; }).join('');
    const jobBars = jobSkills.map((s, idx) => { const pts = Number(jobAlloc[s.id]||0); const pct = rev.jobTotalPoints ? Math.round(pts/rev.jobTotalPoints*100) : 0; return `<div class="bar"><div class="bar__label">${escapeHtml(s.name)}</div><div class="bar__track"><div class="bar__fill" style="width:${pct}%; background:${jobSkillColor(s.id, idx)}"></div></div><div class="bar__val">${pts}</div></div>`; }).join('');
    const evidence = (rev.evidence||[]).map(ev => `<div class="card card--flat"><div style="font-weight:900">${escapeHtml(attrName(ev.attributeId))}: ${escapeHtml(ev.title||'Evidence')}</div><div class="muted small" style="margin-top:8px"><b>Impact:</b> ${escapeHtml(ev.impact||'')}</div>${ev.links ? `<div class="muted small" style="margin-top:6px"><b>Link:</b> ${escapeHtml(ev.links)}</div>` : ''}</div>`).join('');
    return `${pageHeader(`Employee View — ${emp.name}`, 'This is what an employee would see after release. The first layer shows universal strengths; the second shows how they stand out inside the role.', `<div class="hstack">${statusBadge(rev.status)}</div>`)}
      <div class="grid2"><div class="card"><div style="font-weight:900">Overall rating</div><div style="margin-top:8px; font-weight:800">${escapeHtml(rating ? rating.label : '—')}</div><div class="muted small" style="margin-top:6px">${escapeHtml(rating ? rating.desc : '')}</div><hr class="sep"/><div style="font-weight:900">Top universal strengths</div><div style="margin-top:8px">${escapeHtml(topAttributesByPoints(alloc).map(attrName).join(', ') || '—')}</div><hr class="sep"/><div style="font-weight:900">Top ${escapeHtml(emp.jobFamily)} strengths</div><div style="margin-top:8px">${escapeHtml(topJobSkillsByPoints(emp.jobFamily, jobAlloc).slice(0,3).map(id => jobSkillName(emp.jobFamily, id)).join(', ') || '—')}</div><hr class="sep"/><div style="font-weight:900">Growth focus</div>${(rev.growthFocus||[]).length ? `<ul style="margin:8px 0 0 18px">${(rev.growthFocus||[]).map(g => `<li><b>${escapeHtml(g.label || attrName(g.attributeId))}</b>${g.notes ? ` — <span class="muted small">${escapeHtml(g.notes)}</span>` : ''}</li>`).join('')}</ul>` : `<div class="muted small" style="margin-top:8px">—</div>`}${rev.supportNeeded ? `<div class="muted small" style="margin-top:10px"><b>Support needed:</b> ${escapeHtml(rev.supportNeeded)}</div>` : ''}</div><div class="vstack"><div class="card"><div style="font-weight:900">Universal strength allocation profile</div><div class="muted small" style="margin-top:6px">Where impact was most visible this cycle.</div><div class="barchart" style="margin-top:12px">${bars}</div></div><div class="card"><div style="font-weight:900">Role-specific profile — ${escapeHtml(emp.jobFamily)}</div><div class="muted small" style="margin-top:6px">How the manager sees this person’s in-role craft strengths.</div><div class="barchart" style="margin-top:12px">${jobBars}</div></div></div></div><div class="card"><div style="font-weight:900">Evidence</div><div class="vstack" style="margin-top:10px">${evidence || `<div class="muted small">No evidence available yet.</div>`}</div></div><div class="hstack" style="justify-content:flex-end"><a class="btn" href="#/my-team">Back to My Team</a></div>`;
  }

  function wireReview(empId, query){
    const emp = getEmployee(empId); if(!emp) return;
    const rev = getReview(empId);
    $$('.step').forEach(s => s.addEventListener('click', () => { location.hash = `#/review/${empId}?step=${s.getAttribute('data-step')}`; }));
    const ratingSelect = $('#ratingSelect');
    if(ratingSelect){
      ratingSelect.addEventListener('change', () => {
        rev.ratingLevelId = ratingSelect.value;
        const r = getRatingLevel(rev.ratingLevelId);
        rev.totalPoints = r ? r.points : 0;
        rev.jobTotalPoints = rev.jobTotalPoints || Math.max(4, Math.round(rev.totalPoints * 0.5));
        const map = {8:4,10:5,12:6,15:7,18:8};
        rev.jobTotalPoints = map[rev.totalPoints] || Math.max(4, Math.round(rev.totalPoints * 0.5));
        clampAllocationToConstraints(rev);
        clampJobAllocationToConstraints(rev, emp.jobFamily);
        saveState(); render(); showToast('Rating updated. Budgets recalculated.');
      });
      const go2 = $('#goStep2'); if(go2) go2.addEventListener('click', () => location.hash = `#/review/${empId}?step=2`);
    }
    const back1 = $('#backStep1'); if(back1) back1.addEventListener('click', () => location.hash = `#/review/${empId}?step=1`);
    const back2 = $('#backStep2'); if(back2) back2.addEventListener('click', () => location.hash = `#/review/${empId}?step=2`);
    const back3 = $('#backStep3'); if(back3) back3.addEventListener('click', () => location.hash = `#/review/${empId}?step=3`);
    const go3 = $('#goStep3'); if(go3) go3.addEventListener('click', () => location.hash = `#/review/${empId}?step=3`);
    const go4 = $('#goStep4'); if(go4) go4.addEventListener('click', () => location.hash = `#/review/${empId}?step=4`);
    const clearAlloc = $('#clearAlloc'); if(clearAlloc) clearAlloc.addEventListener('click', () => { rev.allocations = Object.fromEntries(state.attributes.map(a => [a.id,0])); saveState(); render(); });
    const autoFill = $('#autoFill'); if(autoFill) autoFill.addEventListener('click', () => { autoFillRemaining(rev); saveState(); render(); });
    const clearJob = $('#clearJobAlloc'); if(clearJob) clearJob.addEventListener('click', () => { rev.jobAllocations = Object.fromEntries(getJobSkillCatalog(emp.jobFamily).map(s => [s.id,0])); saveState(); render(); });
    const autoJob = $('#autoFillJob'); if(autoJob) autoJob.addEventListener('click', () => { autoFillRemainingJob(rev, emp.jobFamily); saveState(); render(); });
    const priorBtn = $('#viewPriorDetails'); if(priorBtn) priorBtn.addEventListener('click', () => {
      const prev = rev.previous; if(!prev) return;
      const body = `<div class="vstack"><div class="help"><b>${escapeHtml(prev.cycleName)}</b><br/>Rating: <b>${escapeHtml(getRatingLevel(prev.ratingLevelId)?.label || '—')}</b> • Universal budget: <b>${prev.totalPoints}</b> • Role budget: <b>${prev.jobTotalPoints||0}</b></div><div class="grid2"><div>${buildGenericAllocTable(state.attributes, prev.allocations, (entry)=>entry.name)}</div><div>${buildGenericAllocTable(getJobSkillCatalog(emp.jobFamily), prev.jobAllocations||{}, (entry)=>entry.name)}</div></div></div>`;
      openModal({ title:'Prior cycle — details', bodyHtml: body, footerHtml:`<button class="btn btn--primary" id="mOk" type="button">Done</button>` }); $('#mOk').addEventListener('click', closeModal);
    });
    $$('.allocRow[data-attr]').forEach(row => { const attrId = row.getAttribute('data-attr'); const minus = $('.btnMinus', row); const plus = $('.btnPlus', row); if(minus) minus.addEventListener('click', () => adjustPoints(empId, attrId, -1)); if(plus) plus.addEventListener('click', () => adjustPoints(empId, attrId, +1)); });
    $$('.allocRow[data-job-skill]').forEach(row => { const skillId = row.getAttribute('data-job-skill'); const minus = $('.jobBtnMinus', row); const plus = $('.jobBtnPlus', row); if(minus) minus.addEventListener('click', () => adjustJobPoints(empId, skillId, -1)); if(plus) plus.addEventListener('click', () => adjustJobPoints(empId, skillId, +1)); });
    $$('.infoBtn').forEach(btn => btn.addEventListener('click', () => { const attrId = btn.getAttribute('data-attr'); const a = state.attributes.find(x => x.id === attrId); if(!a) return; const body = `<div class="vstack"><div class="help"><b>${escapeHtml(a.name)}</b><br/>${escapeHtml(a.desc)}</div><div><div class="muted small" style="font-weight:900; margin-top:10px">Example signals</div><ul style="margin:8px 0 0 18px; color:#1f2937">${a.examples.map(ex => `<li>${escapeHtml(ex)}</li>`).join('')}</ul></div></div>`; openModal({ title:a.name, bodyHtml:body, footerHtml:`<button class="btn btn--primary" id="mOk" type="button">Done</button>` }); $('#mOk').addEventListener('click', closeModal); }));
    $$('.jobInfoBtn').forEach(btn => btn.addEventListener('click', () => { const skillId = btn.getAttribute('data-job-skill'); const body = `<div class="vstack"><div class="help"><b>${escapeHtml(jobSkillName(emp.jobFamily, skillId))}</b><br/>${escapeHtml(jobSkillDesc(emp.jobFamily, skillId))}</div><div class="muted small">This is a role-specific signal and powers the Job Family Insights and Internal Mobility views.</div></div>`; openModal({ title: jobSkillName(emp.jobFamily, skillId), bodyHtml: body, footerHtml:`<button class="btn btn--primary" id="mOk" type="button">Done</button>` }); $('#mOk').addEventListener('click', closeModal); }));
    $$('.btnAddEvidence').forEach(btn => btn.addEventListener('click', () => { addEvidence(empId, btn.getAttribute('data-attr')); saveState(); render(); }));
    $$('button[data-evid]').forEach(btn => { if(btn.textContent.trim() !== 'Delete') return; btn.addEventListener('click', () => { const evid = btn.getAttribute('data-evid'); const idx = (rev.evidence||[]).findIndex(e => e.id === evid); if(idx >= 0){ rev.evidence.splice(idx,1); saveState(); render(); } }); });
    $$('.eSituation').forEach(t => t.addEventListener('input', () => updateEvidenceField(empId, t.dataset.evid, 'situation', t.value)));
    $$('.eActions').forEach(t => t.addEventListener('input', () => updateEvidenceField(empId, t.dataset.evid, 'actions', t.value)));
    $$('.eImpact').forEach(t => t.addEventListener('input', () => updateEvidenceField(empId, t.dataset.evid, 'impact', t.value)));
    $$('.eLink').forEach(i => i.addEventListener('input', () => updateEvidenceField(empId, i.dataset.evid, 'links', i.value)));
    const supportNeeded = $('#supportNeeded'); if(supportNeeded) supportNeeded.addEventListener('input', () => { rev.supportNeeded = supportNeeded.value; saveState(); });
    $$('.chip').forEach(ch => ch.addEventListener('click', () => { const attrId = ch.getAttribute('data-gf'); if(!attrId) return; toggleGrowthFocus(empId, attrId); saveState(); render(); }));
    $$('.gfNotes').forEach(inp => inp.addEventListener('input', () => { const idx = Number(inp.dataset.gfidx); if(rev.growthFocus && rev.growthFocus[idx]){ rev.growthFocus[idx].notes = inp.value; saveState(); } }));
    $$('.btnRemoveGf').forEach(btn => btn.addEventListener('click', () => { const idx = Number(btn.dataset.gfidx); if(rev.growthFocus && rev.growthFocus[idx]){ rev.growthFocus.splice(idx,1); saveState(); render(); } }));
    const managerSummary = $('#managerSummary'); if(managerSummary) managerSummary.addEventListener('input', () => { rev.managerSummary = managerSummary.value; saveState(); });
    const saveDraftBtn = $('#saveDraft'); if(saveDraftBtn) saveDraftBtn.addEventListener('click', () => { saveState(); showToast('Saved.'); });
    const submitReviewBtn = $('#submitReview'); if(submitReviewBtn) submitReviewBtn.addEventListener('click', () => { const issues = validateReview(rev); if(issues.length){ showToast('Please resolve validation issues before submitting.'); return; } rev.status = 'SUBMITTED'; rev.submittedAt = new Date().toISOString(); saveState(); showToast('Review submitted.'); location.hash = '#/my-team'; });
  }

  function computeCapitalRowsGeneric(emps, entries, allocGetter, budgetGetter){
    const n = emps.length || 1;
    const totals = Object.fromEntries(entries.map(e => [e.id, 0]));
    const coverage = Object.fromEntries(entries.map(e => [e.id, 0]));
    const elite = Object.fromEntries(entries.map(e => [e.id, 0]));
    const eliteThreshold = (entries === state.attributes) ? 5 : (state.constraints.jobMaxPointsPerSkill || 3);
    let totalCapital = 0;
    let allocatedCapital = 0;
    emps.forEach(emp => {
      const budget = Number(budgetGetter(emp))||0;
      const alloc = allocGetter(emp) || {};
      totalCapital += budget;
      entries.forEach(e => {
        const v = Number(alloc[e.id]||0);
        totals[e.id] += v;
        if(v > 0) coverage[e.id] += 1;
        if(v >= eliteThreshold) elite[e.id] += 1;
      });
    });
    allocatedCapital = Object.values(totals).reduce((s,v)=> s + Number(v||0), 0);
    const baseline = 1 / (entries.length || 1);
    const rows = entries.map((e, idx) => ({
      id:e.id, name:e.name, desc:e.desc || '', points: totals[e.id], share: totalCapital ? totals[e.id]/totalCapital : 0,
      coveragePct: n ? coverage[e.id]/n : 0, elitePct: n ? elite[e.id]/n : 0, delta:(totalCapital ? totals[e.id]/totalCapital : 0) - baseline, color: (entries===state.attributes ? skillColor(e.id) : jobSkillColor(e.id, idx))
    })).sort((a,b)=> b.share - a.share);
    return { n, totalCapital, allocatedCapital, baseline, rows, hhi: rows.reduce((s,r)=> s + r.share*r.share, 0) };
  }

  function renderDonutLegend(rows, allocatedCapital){
    return `
      <div class="portfolioPanel compactPortfolio">
        <div class="portfolioDonutWrap"><div class="portfolioDonut" style="background:${donutGradient(rows)}"><div class="portfolioDonut__inner"><div class="portfolioDonut__value">${allocatedCapital}</div><div class="portfolioDonut__label">allocated pts</div></div></div></div>
        <div class="legendTableWrap"><table class="table legendTable"><thead><tr><th>Skill</th><th style="text-align:right">%</th></tr></thead><tbody>
          ${rows.map(r => `<tr class="attrRow" data-attr="${r.id}" style="cursor:pointer"><td><div class="legendSkillCell"><span class="mixLegend__swatch" style="background:${r.color}"></span><span class="mixLegend__label">${escapeHtml(r.name)}</span></div></td><td style="font-family:var(--mono); text-align:right">${(r.share*100).toFixed(1)}%</td></tr>`).join('')}
        </tbody></table></div>
      </div>`;
  }
  function renderSkillBars(rows, title, subtitle){
    const maxShare = Math.max(...rows.map(r => r.share), 0.0001);
    return `<div class="card"><div class="hstack" style="justify-content:space-between; align-items:flex-start"><div><div style="font-weight:900">${title}</div><div class="muted small" style="margin-top:6px">${subtitle}</div></div><div class="muted small">Dynamic scale</div></div><div class="metricRows spaciousMetricRows" style="margin-top:14px">${rows.map(r => `<button class="metricRow attrRow metricRow--wide" data-attr="${r.id}" type="button"><div><div class="metricRow__title">${escapeHtml(r.name)}</div><div class="metricRow__sub">${r.points} pts • ${(r.share*100).toFixed(1)}% of total</div></div><div class="metricRow__track metricRow__track--tall"><div class="metricRow__fill" style="width:${(r.share/maxShare)*100}%; background:${r.color}"></div></div><div class="metricRow__value">${r.points}</div></button>`).join('')}</div></div>`;
  }
  function renderCoverageSection(rows){
    const maxCoverage = Math.max(...rows.map(r => r.coveragePct), 0.01);
    const maxElite = Math.max(...rows.map(r => r.elitePct), 0.01);
    return `<div class="card"><div style="font-weight:900">Coverage and depth</div><div class="muted small" style="margin-top:6px">Coverage shows breadth across people. Expert density shows where the sharpest signals live.</div><div class="split split--insight" style="margin-top:14px"><div><div class="sectionMiniTitle">Coverage (% of people)</div><div class="miniMetrics" style="margin-top:10px">${rows.map(r => `<button class="miniMetric attrRow" data-attr="${r.id}" type="button"><div class="miniMetric__label">${escapeHtml(r.name)}</div><div class="miniMetric__track"><div class="miniMetric__fill" style="width:${(r.coveragePct/maxCoverage)*100}%"></div></div><div class="miniMetric__value">${(r.coveragePct*100).toFixed(0)}%</div></button>`).join('')}</div></div><div><div class="sectionMiniTitle">Expert density</div><div class="miniMetrics" style="margin-top:10px">${rows.map(r => `<button class="miniMetric attrRow" data-attr="${r.id}" type="button"><div class="miniMetric__label">${escapeHtml(r.name)}</div><div class="miniMetric__track"><div class="miniMetric__fill miniMetric__fill--gold" style="width:${(r.elitePct/maxElite)*100}%"></div></div><div class="miniMetric__value">${(r.elitePct*100).toFixed(0)}%</div></button>`).join('')}</div></div></div></div>`;
  }
  function renderGapSection(rows, baseline){
    const gaps = rows.slice().sort((a,b)=> a.delta - b.delta).slice(0,3);
    const clusters = rows.slice().sort((a,b)=> b.delta - a.delta).slice(0,3);
    return `<div class="card"><div style="font-weight:900">Gap finder</div><div class="muted small" style="margin-top:6px">Compared against the even-mix baseline of ${(baseline*100).toFixed(1)}%.</div><div class="calloutRow" style="margin-top:14px"><div class="callout"><div class="callout__label">Largest gap</div><div class="callout__value">${escapeHtml(gaps[0]?.name || '—')}</div><div class="muted small">${gaps[0] ? `${Math.abs(gaps[0].delta*100).toFixed(1)} pts below baseline.` : '—'}</div></div><div class="callout"><div class="callout__label">Largest cluster</div><div class="callout__value">${escapeHtml(clusters[0]?.name || '—')}</div><div class="muted small">${clusters[0] ? `${(clusters[0].delta*100).toFixed(1)} pts above baseline.` : '—'}</div></div></div><table class="table insightsTable" style="margin-top:14px"><thead><tr><th>Skill</th><th>% of total</th><th>Points</th><th>Coverage</th><th>Δ vs baseline</th></tr></thead><tbody>${rows.map(r => `<tr class="attrRow" data-attr="${r.id}" style="cursor:pointer"><td style="font-weight:900">${escapeHtml(r.name)}</td><td style="font-family:var(--mono)">${(r.share*100).toFixed(1)}%</td><td style="font-family:var(--mono)">${r.points}</td><td style="font-family:var(--mono)">${(r.coveragePct*100).toFixed(0)}%</td><td><span class="${r.delta >= 0 ? 'badge badge--ok' : 'badge badge--warn'}">${r.delta >=0 ? '+' : '−'}${Math.abs(r.delta*100).toFixed(1)} pts</span></td></tr>`).join('')}</tbody></table></div>`;
  }
  function renderHeatmapCard({ entries, shares, counts, groupsSorted, baseline, label, drillMode }){
    let maxAbsDelta = 0.02;
    groupsSorted.forEach(g => entries.forEach(e => { maxAbsDelta = Math.max(maxAbsDelta, Math.abs((shares[g][e.id]||0)-baseline)); }));
    const rows = groupsSorted.map(g => `<tr><td class="heatRowLabel"><div class="heatRowLabel__main">${escapeHtml(g)} <span class="muted small">(${counts[g]||0})</span></div><div class="heatRowLabel__sub">${entries.map(e => ({name:e.name, share:shares[g][e.id]||0})).sort((a,b)=>b.share-a.share).slice(0,2).map(x => x.name).join(' • ')}</div></td>${entries.map((e,idx)=>{ const s = shares[g][e.id]||0; const delta = s - baseline; const intensity = Math.min(1, Math.abs(delta)/maxAbsDelta); const bg = delta >=0 ? `rgba(5,150,105,${0.08 + intensity*0.42})` : `rgba(220,38,38,${0.08 + intensity*0.34})`; return `<td class="heatCell" style="background:${bg}"><div class="heatCell__value">${(s*100).toFixed(1)}%</div><div class="heatCell__delta">${delta>=0?'+':'−'}${Math.abs(delta*100).toFixed(1)} pts</div></td>`; }).join('')}</tr>`).join('');
    return `<div class="card" style="margin-top:16px"><div class="hstack" style="justify-content:space-between; align-items:flex-start"><div><div style="font-weight:900">${escapeHtml(label)}</div><div class="muted small" style="margin-top:6px">Dynamic heat scale makes gaps and clusters jump out while keeping headers easy to scan.</div></div><div class="heatLegend"><span class="heatLegend__chip heatLegend__chip--pos">Above baseline</span><span class="heatLegend__chip heatLegend__chip--neg">Below baseline</span></div></div><div class="tableScroll"><table class="table heatmapTable heatmapTable--strong heatmapTable--v7" style="margin-top:14px"><thead><tr><th>${label.includes('Job family') ? 'Job family' : 'Team'}</th>${entries.map(e => `<th><span class="heatHead">${stackHeaderText(e.name)}</span></th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div></div>`;
  }
  function computeGenericHeatmap(emps, groupKey, entries, allocGetter, budgetGetter){
    const groups = Array.from(new Set(emps.map(e => e[groupKey] || '—'))).sort();
    const shares = {}; const counts = {};
    groups.forEach(g => { shares[g] = {}; counts[g]=0; entries.forEach(e => shares[g][e.id]=0); });
    const capital = Object.fromEntries(groups.map(g => [g,0]));
    emps.forEach(emp => { const g = emp[groupKey] || '—'; counts[g]+=1; const rev = getReview(emp.id); const alloc = allocGetter(rev, emp) || {}; capital[g]+= Number(budgetGetter(rev, emp))||0; entries.forEach(e => { shares[g][e.id] += Number(alloc[e.id]||0); }); });
    groups.forEach(g => entries.forEach(e => { shares[g][e.id] = capital[g] ? shares[g][e.id]/capital[g] : 0; }));
    const groupsSorted = groups.slice().sort((a,b)=> Math.max(...entries.map(e => shares[b][e.id]||0)) - Math.max(...entries.map(e => shares[a][e.id]||0)));
    return { shares, counts, groupsSorted, baseline: 1/(entries.length||1) };
  }

  function stackHeaderText(name){
    const parts = String(name||'').split(' ');
    if(parts.length <= 1) return escapeHtml(name||'');
    if(parts.length === 2) return `${escapeHtml(parts[0])}<br/>${escapeHtml(parts[1])}`;
    const split = Math.ceil(parts.length / 2);
    return `${escapeHtml(parts.slice(0, split).join(' '))}<br/>${escapeHtml(parts.slice(split).join(' '))}`;
  }

  function summarizeThemesFromReviews(emps){
    const text = emps.map(e => {
      const rev = getReview(e.id) || {};
      return [rev.summary || '', rev.managerSummary || '', ...(rev.evidence || []).map(ev => `${ev.title||''} ${ev.actions||''} ${ev.impact||''}`)].join(' ');
    }).join(' ').toLowerCase();
    const themeBank = [
      { label:'leadership bench', terms:['leadership','coach','mentor','ownership','manager'] },
      { label:'customer growth', terms:['customer','client','retention','deal','adoption'] },
      { label:'operational rigor', terms:['cadence','process','predictability','delivery','execution'] },
      { label:'innovation and automation', terms:['automation','innovation','improvement','platform','ml'] },
      { label:'strategic framing', terms:['strategy','market','recommendation','decision','tradeoff'] },
      { label:'adaptability', terms:['change','learned','new','shift','adapt'] },
    ];
    const scored = themeBank.map(t => ({ label:t.label, score:t.terms.reduce((s,term) => s + (text.split(term).length - 1), 0) }))
      .filter(t => t.score > 0)
      .sort((a,b) => b.score - a.score);
    return scored.slice(0,3).map(x => x.label);
  }

  function buildOrgAiSummary(emps, rows){
    const top = rows.slice(0,3);
    const gap = rows.slice().sort((a,b)=> a.delta - b.delta).slice(0,2);
    const teams = Array.from(new Set(emps.map(e => e.team))).length;
    const families = Array.from(new Set(emps.map(e => e.jobFamily))).length;
    const themes = summarizeThemesFromReviews(emps);
    return `<div class="card aiSummaryCard"><div class="aiSummaryCard__title">AI summary</div><div class="aiSummaryCard__body">This view covers <b>${emps.length}</b> people across <b>${teams}</b> teams and <b>${families}</b> job families. The portfolio clusters most around <b>${escapeHtml(top[0]?.name || '—')}</b>${top[1] ? ` and <b>${escapeHtml(top[1].name)}</b>` : ''}, while the clearest underweight areas are <b>${escapeHtml(gap[0]?.name || '—')}</b>${gap[1] ? ` and <b>${escapeHtml(gap[1].name)}</b>` : ''}. Review language most often points to <b>${escapeHtml(themes[0] || 'operational rigor')}</b>${themes[1] ? ` and <b>${escapeHtml(themes[1])}</b>` : ''}. Practical implication: keep hiring and development focused on the underweight skills while using the clustered strengths as the core of succession and stretch assignments.</div></div>`;
  }

  function buildJobFamilyAiSummary(family, emps, rows){
    const top = rows.slice(0,2);
    const gap = rows.slice().sort((a,b)=> a.delta - b.delta).slice(0,2);
    const themes = summarizeThemesFromReviews(emps);
    const teams = Array.from(new Set(emps.map(e => e.team))).length;
    return `<div class="card aiSummaryCard"><div class="aiSummaryCard__title">AI summary</div><div class="aiSummaryCard__body"><b>${escapeHtml(family)}</b> has <b>${emps.length}</b> people across <b>${teams}</b> teams in this cut. The craft profile is strongest in <b>${escapeHtml(top[0]?.name || '—')}</b>${top[1] ? ` and <b>${escapeHtml(top[1].name)}</b>` : ''}, while the biggest gaps sit in <b>${escapeHtml(gap[0]?.name || '—')}</b>${gap[1] ? ` and <b>${escapeHtml(gap[1].name)}</b>` : ''}. Review commentary emphasizes <b>${escapeHtml(themes[0] || 'execution')}</b>${themes[1] ? ` and <b>${escapeHtml(themes[1])}</b>` : ''}, suggesting the right mix of focus areas for hiring, capability building, and next-cycle development.</div></div>`;
  }

  function buildArchetypeAiSummary(rows){
    const counts = {};
    rows.forEach(r => counts[r.arch.name] = (counts[r.arch.name]||0) + 1);
    const ranked = Object.entries(counts).sort((a,b)=> b[1]-a[1]);
    const trajectories = {};
    rows.forEach(r => trajectories[r.traj.name] = (trajectories[r.traj.name]||0) + 1);
    const topTraj = Object.entries(trajectories).sort((a,b)=> b[1]-a[1])[0];
    return `<div class="card aiSummaryCard" style="margin-top:16px"><div class="aiSummaryCard__title">AI summary</div><div class="aiSummaryCard__body">The strongest archetype signal in this view is <b>${escapeHtml(ranked[0]?.[0] || '—')}</b>, followed by <b>${escapeHtml(ranked[1]?.[0] || '—')}</b>. That means the org currently leans toward those talent shapes when people combine strengths, role-specific craft, tenure, and review language. The most common trajectory category is <b>${escapeHtml(topTraj?.[0] || 'Stable trajectory')}</b>, which helps explain why people were sorted the way they were and where promotion, succession, or redeployment conversations should start.</div></div>`;
  }

  function buildTrajectoryAiSummary(rows){
    const counts = {};
    rows.forEach(r => counts[r.traj.name] = (counts[r.traj.name]||0) + 1);
    const ranked = Object.entries(counts).sort((a,b)=> b[1]-a[1]);
    const highRisk = rows.filter(r => ['High performer declining','Needs re-acceleration'].includes(r.traj.name)).length;
    return `<div class="card aiSummaryCard" style="margin-top:16px"><div class="aiSummaryCard__title">AI summary</div><div class="aiSummaryCard__body">Trajectory blends current rating, prior-cycle movement, and tenure. The biggest group here is <b>${escapeHtml(ranked[0]?.[0] || 'Stable trajectory')}</b>, followed by <b>${escapeHtml(ranked[1]?.[0] || '—')}</b>. There are <b>${highRisk}</b> people in decline or re-acceleration buckets, which is where managers should tighten coaching plans. This page is designed to help you separate people who are steady from people whose momentum is changing quickly.</div></div>`;
  }
  function viewInsights(){
    ensureExtendedNav();
    const u = getCurrentUser();
    const base = (u && u.role === 'HR') ? state.users.employees.slice() : (u ? orgReportsOf(u.id) : state.users.employees.slice());
    const teams = Array.from(new Set(base.map(e => e.team))).sort();
    const jobFamilies = Array.from(new Set(base.map(e => e.jobFamily))).sort();
    return `${pageHeader('Org Insights', 'Executive view of the universal skill portfolio. Universal skills stay here; role-specific craft moves to Job Family Insights.')}
      <div class="card"><div class="filtersRow filtersRow--wide"><div class="filterField"><label class="muted small">Population</label><select id="insGroup"><option value="ALL">All employees</option><option value="EXCEEDS_PLUS">Exceeds+ only</option><option value="MEETS_PLUS">Meets+ only</option><option value="SUBMITTED">Submitted reviews</option></select></div><div class="filterField"><label class="muted small">Team</label><select id="insTeam"><option>All teams</option>${teams.map(t => `<option>${escapeHtml(t)}</option>`).join('')}</select></div><div class="filterField"><label class="muted small">Job family</label><select id="insJobFamily"><option>All job families</option>${jobFamilies.map(t => `<option>${escapeHtml(t)}</option>`).join('')}</select></div><div class="filterField"><label class="muted small">Heatmap</label><select id="insBreakdown"><option value="TEAM">Team heatmap</option><option value="JOBFAMILY">Job family heatmap</option></select></div></div><div class="muted small" style="margin-top:12px">The charts scale dynamically so concentration, gaps, and coverage are legible at a glance.</div></div><div id="insDashboard"></div>`;
  }
  function insightsDashboardHtml({ group, team, jobFamily, breakdown }){
    const emps = filterEmployees({ group, team, jobFamily });
    const res = computeCapitalRowsGeneric(emps, state.attributes, (emp)=> getReview(emp.id).allocations, (emp)=> getReview(emp.id).totalPoints);
    const grouped = computeGenericHeatmap(emps, breakdown === 'JOBFAMILY' ? 'jobFamily' : 'team', state.attributes, (rev)=>rev.allocations, (rev)=>rev.totalPoints);
    const topThree = res.rows.slice(0,3).map(r => `${r.name} ${(r.share*100).toFixed(1)}%`).join(' • ');
    return `<div class="kpis" style="margin-top:16px"><div class="kpiCard"><div class="kpiCard__label">People in view</div><div class="kpiCard__value">${res.n}</div><div class="kpiCard__sub">Filtered population.</div></div><div class="kpiCard"><div class="kpiCard__label">Strength capital</div><div class="kpiCard__value">${res.allocatedCapital}</div><div class="kpiCard__sub">Allocated subtotal of the universal portfolio.</div></div><div class="kpiCard"><div class="kpiCard__label">Even-mix baseline</div><div class="kpiCard__value">${(res.baseline*100).toFixed(1)}%</div><div class="kpiCard__sub">Neutral comparison point per skill.</div></div><div class="kpiCard"><div class="kpiCard__label">Portfolio concentration</div><div class="kpiCard__value">${(res.hhi*100).toFixed(1)}</div><div class="kpiCard__sub">Higher means the portfolio clusters into fewer skills.</div></div></div>
      <div class="grid2 spaciousGrid" style="margin-top:16px">${renderSkillBars(res.rows, 'Strength capital by skill', `Top concentration: ${topThree || '—'}`)}<div class="card portfolioMixCard"><div class="hstack" style="justify-content:space-between; align-items:flex-start"><div><div style="font-weight:900">Portfolio mix</div><div class="muted small" style="margin-top:6px">A single donut with a clean legend showing each skill’s share of the total portfolio.</div></div><div class="muted small">${res.allocatedCapital} pts</div></div>${renderDonutLegend(res.rows, res.allocatedCapital)}</div></div>
      <div style="margin-top:16px">${renderCoverageSection(res.rows)}</div>
      <div style="margin-top:16px">${renderGapSection(res.rows, res.baseline)}</div>
      ${renderHeatmapCard({ entries: state.attributes, shares: grouped.shares, counts: grouped.counts, groupsSorted: grouped.groupsSorted, baseline: grouped.baseline, label: breakdown === 'JOBFAMILY' ? 'Job family heatmap' : 'Team heatmap', drillMode:'universal' })}
      ${buildOrgAiSummary(emps, res.rows)}`;
  }
  function wireInsights(){
    const groupSel = $('#insGroup'); const teamSel = $('#insTeam'); const jfSel = $('#insJobFamily'); const brSel = $('#insBreakdown');
    function rerender(){ $('#insDashboard').innerHTML = insightsDashboardHtml({ group: groupSel.value, team: teamSel.value, jobFamily: jfSel.value, breakdown: brSel.value }); wireInsightsDrill(); }
    [groupSel,teamSel,jfSel,brSel].forEach(el => el && el.addEventListener('change', rerender));
    rerender();
  }
  function wireInsightsDrill(){ $$('.attrRow').forEach(row => row.addEventListener('click', () => { const attrId = row.getAttribute('data-attr'); if(attrId) openAttrDrill(attrId); })); }
  function openAttrDrill(attrId){
    const a = state.attributes.find(x => x.id === attrId);
    const group = $('#insGroup') ? $('#insGroup').value : 'ALL';
    const team = $('#insTeam') ? $('#insTeam').value : 'All teams';
    const jobFamily = $('#insJobFamily') ? $('#insJobFamily').value : 'All job families';
    const emps = filterEmployees({ group, team, jobFamily });
    const rows = emps.map(e => { const rev = getReview(e.id); const pts = Number(rev.allocations[attrId]||0); return { name:e.name, team:e.team, jobFamily:e.jobFamily, title:e.title, rating:getRatingLevel(rev.ratingLevelId)?.label || '—', pts, share: rev.totalPoints ? Math.round((pts/rev.totalPoints)*100) : 0 }; }).sort((x,y)=> y.pts - x.pts || y.share - x.share);
    openModal({ title:'Universal skill detail', bodyHtml:`<div class="vstack"><div class="help"><b>${escapeHtml(a ? a.name : attrId)}</b><br/>${escapeHtml(a ? a.desc : '')}</div><table class="table"><thead><tr><th>Employee</th><th>Team</th><th>Job family</th><th>Rating</th><th>Points</th><th>Share</th></tr></thead><tbody>${rows.map(r => `<tr><td style="font-weight:900">${escapeHtml(r.name)}</td><td class="muted small">${escapeHtml(r.team)} • ${escapeHtml(r.title)}</td><td class="muted small">${escapeHtml(r.jobFamily)}</td><td>${escapeHtml(r.rating)}</td><td style="font-family:var(--mono)">${r.pts}</td><td style="font-family:var(--mono)">${r.share}%</td></tr>`).join('')}</tbody></table></div>`, footerHtml:`<button class="btn btn--primary" id="mOk" type="button">Done</button>`}); $('#mOk').addEventListener('click', closeModal);
  }

  function viewJobFamilyInsights(){
    ensureExtendedNav();
    const u = getCurrentUser();
    const base = (u && u.role === 'HR') ? state.users.employees.slice() : (u ? orgReportsOf(u.id) : state.users.employees.slice());
    const jobFamilies = Array.from(new Set(base.map(e => e.jobFamily).filter(f => getJobSkillCatalog(f).length))).sort();
    const teams = Array.from(new Set(base.map(e => e.team))).sort();
    const defaultFamily = jobFamilies[0] || 'Engineering';
    return `${pageHeader('Job Family Insights', 'Role-specific craft signals. This keeps the enterprise-wide Org Insights clean while still surfacing what excellence looks like inside each function.')}
      <div class="card"><div class="filtersRow filtersRow--wide"><div class="filterField"><label class="muted small">Job family</label><select id="jfiFamily">${jobFamilies.map(f => `<option ${f===defaultFamily?'selected':''}>${escapeHtml(f)}</option>`).join('')}</select></div><div class="filterField"><label class="muted small">Population</label><select id="jfiGroup"><option value="ALL">All employees</option><option value="EXCEEDS_PLUS">Exceeds+ only</option><option value="MEETS_PLUS">Meets+ only</option></select></div><div class="filterField"><label class="muted small">Team</label><select id="jfiTeam"><option>All teams</option>${teams.map(t => `<option>${escapeHtml(t)}</option>`).join('')}</select></div></div><div class="muted small" style="margin-top:12px">The second-layer skills come from the five family-specific capabilities tied to each review.</div></div><div id="jfiDashboard"></div>`;
  }
  function jobFamilyInsightsHtml({ family, group, team }){
    const emps = filterEmployees({ group, team, jobFamily: 'All job families' }).filter(e => e.jobFamily === family);
    const entries = getJobSkillCatalog(family);
    const res = computeCapitalRowsGeneric(emps, entries, (emp)=> getReview(emp.id).jobAllocations || {}, (emp)=> getReview(emp.id).jobTotalPoints || 0);
    return `<div class="kpis" style="margin-top:16px"><div class="kpiCard"><div class="kpiCard__label">People in view</div><div class="kpiCard__value">${res.n}</div><div class="kpiCard__sub">${escapeHtml(family)} population in this cut.</div></div><div class="kpiCard"><div class="kpiCard__label">Role capital</div><div class="kpiCard__value">${res.allocatedCapital}</div><div class="kpiCard__sub">Allocated subtotal of role-specific points.</div></div><div class="kpiCard"><div class="kpiCard__label">Even-mix baseline</div><div class="kpiCard__value">${(res.baseline*100).toFixed(1)}%</div><div class="kpiCard__sub">Neutral comparison point across the five family skills.</div></div></div><div class="grid2 spaciousGrid" style="margin-top:16px">${renderSkillBars(res.rows, `${family} craft signals`, 'Dynamic scale makes in-family gaps easier to spot.')}<div class="card portfolioMixCard"><div style="font-weight:900">${family} mix</div><div class="muted small" style="margin-top:6px">Percent of the role-specific portfolio by craft skill.</div>${renderDonutLegend(res.rows, res.allocatedCapital)}</div></div><div style="margin-top:16px">${renderCoverageSection(res.rows)}</div><div style="margin-top:16px">${renderGapSection(res.rows, res.baseline)}</div>${buildJobFamilyAiSummary(family, emps, res.rows)}`;
  }
  function wireJobFamilyInsights(){ const familySel=$('#jfiFamily'); const groupSel=$('#jfiGroup'); const teamSel=$('#jfiTeam'); function rerender(){ $('#jfiDashboard').innerHTML = jobFamilyInsightsHtml({ family: familySel.value, group: groupSel.value, team: teamSel.value }); wireJobFamilyInsightsDrill(familySel.value); } [familySel,groupSel,teamSel].forEach(el=>el&&el.addEventListener('change', rerender)); rerender(); }
  function wireJobFamilyInsightsDrill(family){ $$('.attrRow').forEach(row => row.addEventListener('click', () => { const id=row.getAttribute('data-attr'); if(id) openJobSkillDrill(family, id); })); }
  function openJobSkillDrill(family, skillId){ const emps = state.users.employees.filter(e => e.jobFamily === family); const rows = emps.map(e => { const rev=getReview(e.id); const pts=Number((rev.jobAllocations||{})[skillId]||0); return { name:e.name, team:e.team, title:e.title, rating:getRatingLevel(rev.ratingLevelId)?.label||'—', pts, share:rev.jobTotalPoints ? Math.round((pts/rev.jobTotalPoints)*100):0 }; }).sort((a,b)=>b.pts-a.pts); openModal({ title:'Job-family skill detail', bodyHtml:`<div class="vstack"><div class="help"><b>${escapeHtml(jobSkillName(family, skillId))}</b><br/>${escapeHtml(jobSkillDesc(family, skillId))}</div><table class="table"><thead><tr><th>Employee</th><th>Team</th><th>Rating</th><th>Points</th><th>Share</th></tr></thead><tbody>${rows.map(r=>`<tr><td style="font-weight:900">${escapeHtml(r.name)}</td><td class="muted small">${escapeHtml(r.team)} • ${escapeHtml(r.title)}</td><td>${escapeHtml(r.rating)}</td><td style="font-family:var(--mono)">${r.pts}</td><td style="font-family:var(--mono)">${r.share}%</td></tr>`).join('')}</tbody></table></div>`, footerHtml:`<button class="btn btn--primary" id="mOk" type="button">Done</button>`}); $('#mOk').addEventListener('click', closeModal); }

  function roleMatchScore(empId, job){
    const emp = getEmployee(empId); const rev = getReview(empId); if(!rev || !emp) return 0;
    const alloc = rev.allocations || {}; const jobAlloc = rev.jobAllocations || {};
    const universalSkills = (job.topSkills || []).slice(0, state.constraints.maxStrengthsNonZero);
    const familySkills = (job.familySkills || []).slice(0, state.constraints.jobMaxStrengthsNonZero || 3);
    const weightedUniversal = universalSkills.reduce((s,id,idx)=> s + (Math.max(0, Number(alloc[id]||0) + 0.5) * (universalSkills.length-idx)), 0);
    const maxUniversal = universalSkills.reduce((s,_,idx)=> s + (5.5 * (universalSkills.length-idx)), 0) || 1;
    const weightedFamily = familySkills.reduce((s,id,idx)=> s + ((Number(jobAlloc[id]||0) + 0.45) * (familySkills.length-idx)), 0);
    const maxFamily = familySkills.reduce((s,_,idx)=> s + (((state.constraints.jobMaxPointsPerSkill||3) + 0.45) * (familySkills.length-idx)), 0) || 1;
    let pct = ((weightedUniversal / maxUniversal) * 58) + ((weightedFamily / maxFamily) * 42);
    const strongUniversal = universalSkills.filter(id => Number(alloc[id]||0) >= 4).length;
    const strongFamily = familySkills.filter(id => Number(jobAlloc[id]||0) >= 2).length;
    if(emp.jobFamily === job.jobFamily) pct += 10;
    if(strongUniversal >= Math.min(2, universalSkills.length)) pct += 9;
    if(familySkills.length && strongFamily >= Math.min(2, familySkills.length)) pct += 10;
    if(universalSkills[0] && Number(alloc[universalSkills[0]]||0) >= 4) pct += 5;
    if(familySkills[0] && Number(jobAlloc[familySkills[0]]||0) >= 2) pct += 4;
    return clampInt(pct, 0, 100);
  }
  function openCandidateFitDetail(empId, jobId){
    const emp = getEmployee(empId); const job = (state.mobility?.jobs || []).find(j => j.id === jobId); if(!emp || !job) return;
    const rev = getReview(emp.id); const arch = computeEmployeeArchetype(emp); const score = roleMatchScore(emp.id, job);
    const uniRows = (job.topSkills || []).map(id => `<tr><td>${escapeHtml(attrName(id))}</td><td style="font-family:var(--mono)">${Number(rev.allocations[id]||0)}/5</td><td>${Number(rev.allocations[id]||0) >= 4 ? '<span class="badge badge--ok">Strong</span>' : Number(rev.allocations[id]||0) >= 2 ? '<span class="badge">Developing</span>' : '<span class="badge badge--warn">Thin</span>'}</td></tr>`).join('');
    const familyRows = (job.familySkills || []).map(id => `<tr><td>${escapeHtml(jobSkillName(job.jobFamily, id))}</td><td style="font-family:var(--mono)">${Number((rev.jobAllocations||{})[id]||0)}/${state.constraints.jobMaxPointsPerSkill||3}</td><td>${Number((rev.jobAllocations||{})[id]||0) >= 2 ? '<span class="badge badge--ok">Strong</span>' : Number((rev.jobAllocations||{})[id]||0) >= 1 ? '<span class="badge">Developing</span>' : '<span class="badge badge--warn">Thin</span>'}</td></tr>`).join('');
    openModal({ title:'Candidate fit detail', bodyHtml:`<div class="vstack"><div class="help"><b>${escapeHtml(emp.name)}</b> for <b>${escapeHtml(job.title)}</b><br/>${escapeHtml(arch.name)} • ${escapeHtml(job.jobFamily)} • ${score}% match</div><div class="grid2"><div class="card card--flat"><div style="font-weight:900">Universal signals</div><table class="table" style="margin-top:10px"><thead><tr><th>Required skill</th><th>Signal</th><th>Read</th></tr></thead><tbody>${uniRows}</tbody></table></div><div class="card card--flat"><div style="font-weight:900">Role-specific craft</div><table class="table" style="margin-top:10px"><thead><tr><th>Required skill</th><th>Signal</th><th>Read</th></tr></thead><tbody>${familyRows || '<tr><td colspan="3" class="muted small">No role-specific skills configured.</td></tr>'}</tbody></table></div></div><div class="card card--flat"><div style="font-weight:900">Why this person shows up</div><div class="muted small" style="margin-top:8px">${escapeHtml(arch.rationale)} ${escapeHtml(arch.recommendation)}</div></div></div>`, footerHtml:`<button class="btn btn--primary" id="mOk" type="button">Done</button>`}); $('#mOk').addEventListener('click', closeModal);
  }
  function openRoleDetail(jobId){
    const job = (state.mobility?.jobs || []).find(j => j.id === jobId); if(!job) return;
    const mgr = getEmployee(job.hiringManagerId)?.name || '—';
    const uni = (job.topSkills||[]).map(id => `<li>${escapeHtml(attrName(id))}</li>`).join('');
    const fam = (job.familySkills||[]).map(id => `<li>${escapeHtml(jobSkillName(job.jobFamily, id))}</li>`).join('');
    openModal({ title:'Role details', bodyHtml:`<div class="vstack"><div class="help"><b>${escapeHtml(job.title)}</b><br/><span class="muted small">${escapeHtml(job.jobFamily)} • ${escapeHtml(job.level)} • ${escapeHtml(job.location)} • Hiring manager: ${escapeHtml(mgr)}</span></div><div class="grid2"><div class="card card--flat"><div class="muted small" style="font-weight:900">Universal skills requested</div><ul style="margin:8px 0 0 18px">${uni || '<li>—</li>'}</ul></div><div class="card card--flat"><div class="muted small" style="font-weight:900">Role-specific craft requested</div><ul style="margin:8px 0 0 18px">${fam || '<li>—</li>'}</ul></div></div><div class="muted small" style="line-height:1.6">${job.description || ''}</div></div>`, footerHtml:`<button class="btn btn--primary" id="mOk" type="button">Done</button>`}); $('#mOk').addEventListener('click', closeModal);
  }

  function trajectoryProfile(emp){
    const rev = getReview(emp.id); const prevOrder = ratingOrder(rev.previous?.ratingLevelId); const curOrder = ratingOrder(rev.ratingLevelId); const delta = curOrder - prevOrder; const tenure = emp.tenureYears || 0;
    if(tenure < 1.5 && delta >= 1 && curOrder >= 3) return { name:'New employee rapidly improving', score:89, desc:'Newer to the firm and compounding quickly.' };
    if(curOrder >= 4 && delta <= -1) return { name:'High performer declining', score:42, desc:'Still strong, but downward relative to prior cycle.' };
    if(curOrder >= 4 && delta === 0) return { name:'High performer flat', score:72, desc:'Strong and steady, but not expanding breadth yet.' };
    if(curOrder === 3 && delta >= 1) return { name:'Mid performer rising quickly', score:81, desc:'Moving up fast and building new signal.' };
    if(delta >= 1) return { name:'Steady performer improving', score:74, desc:'Improving year over year.' };
    if(delta <= -1) return { name:'Needs re-acceleration', score:46, desc:'Signal has softened and needs focused attention.' };
    return { name:'Stable trajectory', score:63, desc:'Consistent cycle-over-cycle pattern.' };
  }
  function archetypeCatalog(){
    return {
      'Emerging Leaders': { desc:'Showing leadership signal earlier than tenure would normally suggest.', color:'#7c3aed' },
      'Subject Matter Experts': { desc:'Highly technical or domain-deep contributors with concentrated expertise.', color:'#2563eb' },
      'Customer Growth Catalysts': { desc:'Win through customer judgment, influence, and externally-facing execution.', color:'#ea580c' },
      'Scaled Operators': { desc:'Build repeatability, process discipline, and dependable execution.', color:'#0f766e' },
      'Strategic Connectors': { desc:'Translate analysis into action across functions and stakeholders.', color:'#0891b2' },
      'Adaptive Builders': { desc:'Excel in change, reinvention, and building new muscle quickly.', color:'#16a34a' },
      'Engineering 2.0 Practitioner': { desc:'Combines modern engineering craft, platform thinking, and AI/data fluency.', color:'#4f46e5' }
    };
  }
  function computeEmployeeArchetype(emp){
    const rev = getReview(emp.id); const alloc = rev.allocations||{}; const jobAlloc = rev.jobAllocations||{}; const rating = ratingOrder(rev.ratingLevelId); const tenure = emp.tenureYears||0; const text = [rev.managerSummary||'', ...(rev.evidence||[]).map(e => `${e.title} ${e.actions} ${e.impact}`)].join(' ').toLowerCase();
    const current = id => Number(alloc[id]||0); const jobCurrent = id => Number(jobAlloc[id]||0);
    const scores = {
      'Emerging Leaders': current('leadership')*2.1 + current('influence')*1.6 + current('collaboration')*1.3 + (rating >= 4 ? 2.5 : 0) + (tenure >= 1.5 && tenure <= 5.5 ? 1.6 : 0) + (/coach|direction|ownership|stakeholder/.test(text) ? 1.4 : 0),
      'Subject Matter Experts': current('analytical')*1.8 + current('improvement')*1.5 + current('execution')*1.2 + (tenure >= 3 ? 1.0 : 0) + (current('leadership') <= 2 ? 0.7 : 0) + (/platform|quality|architecture|analysis|model/.test(text) ? 1.2 : 0),
      'Customer Growth Catalysts': current('customer')*2.0 + current('influence')*1.5 + current('collaboration')*1.1 + (/client|customer|retention|pipeline|deal/.test(text) ? 1.2 : 0) + ((emp.jobFamily === 'Sales' || emp.jobFamily === 'Client Services' || emp.jobFamily === 'Marketing') ? 1.1 : 0),
      'Scaled Operators': current('execution')*1.8 + current('improvement')*1.4 + current('collaboration')*1.0 + (tenure >= 2.5 ? 0.8 : 0) + (/cadence|process|predictability|delivery/.test(text) ? 1.2 : 0),
      'Strategic Connectors': current('analytical')*1.3 + current('influence')*1.5 + current('collaboration')*1.2 + current('leadership')*0.8 + (/decision|tradeoff|recommendation|market/.test(text) ? 1.2 : 0),
      'Adaptive Builders': current('adaptability')*1.8 + current('improvement')*1.4 + current('execution')*1.1 + (emp.trajectory === 'accelerating' ? 1.2 : 0) + (/change|learned|shift|new/.test(text) ? 1.2 : 0),
      'Engineering 2.0 Practitioner': (current('analytical')+current('improvement')+current('adaptability'))*1.1 + (jobCurrent('system-design')*1.8) + (jobCurrent('reliability-engineering')*1.5) + (jobCurrent('developer-velocity')*1.3) + (jobCurrent('ml-application')*1.4) + ((emp.jobFamily==='Engineering' || emp.jobFamily==='Data') ? 2.0 : 0) + (/platform|ml|reliability|architecture|automation/.test(text) ? 1.4 : 0)
    };
    const ranked = Object.entries(scores).sort((a,b)=> b[1]-a[1]);
    const [name, score] = ranked[0]; const runnerUp = ranked[1] ? ranked[1][1] : 0; const confidence = clampInt(58 + ((score - runnerUp) * 7), 62, 95);
    return { name, confidence, rationale:`Top universal signals: ${topAttributesByPoints(alloc).slice(0,3).map(attrName).join(', ') || '—'}. Role-specific signals: ${topJobSkillsByPoints(emp.jobFamily, jobAlloc).slice(0,2).map(id => jobSkillName(emp.jobFamily,id)).join(', ') || '—'}. Tenure: ${tenure.toFixed(1)} years.`, recommendation:{'Emerging Leaders':'Best used in stretch leadership assignments, mentoring, and cross-functional initiatives.','Subject Matter Experts':'Best used in principal-IC tracks, complex problem solving, and mentoring on craft.','Customer Growth Catalysts':'Best used in revenue, strategic accounts, and customer-facing growth roles.','Scaled Operators':'Best used in operating cadence, program delivery, and process design.','Strategic Connectors':'Best used in product strategy, biz ops, and roles requiring translation across teams.','Adaptive Builders':'Best used in new ventures, turnarounds, and ambiguous problem spaces.','Engineering 2.0 Practitioner':'Best used in platform, automation, AI-enabled product, and modern engineering transformation work.'}[name], color: archetypeCatalog()[name]?.color || '#64748b' };
  }
  function viewArchetypes(query){
    const u = getCurrentUser(); const base = (u && u.role === 'HR') ? state.users.employees.slice() : (u ? orgReportsOf(u.id) : state.users.employees.slice());
    const teams = Array.from(new Set(base.map(e => e.team))).sort(); const jobFamilies = Array.from(new Set(base.map(e => e.jobFamily))).sort();
    const team = (query && query.get('team')) ? query.get('team') : 'All teams'; const jf = (query && query.get('jf')) ? query.get('jf') : 'All job families'; const archFilter = (query && query.get('arch')) ? query.get('arch') : 'All archetypes';
    let emps = base.slice(); if(team !== 'All teams') emps = emps.filter(e => e.team === team); if(jf !== 'All job families') emps = emps.filter(e => e.jobFamily === jf);
    const rows = emps.map(emp => ({ emp, arch: computeEmployeeArchetype(emp), review: getReview(emp.id), traj: trajectoryProfile(emp) }));
    const catalog = archetypeCatalog(); const archNames = Object.keys(catalog); const counts = {}; rows.forEach(r => counts[r.arch.name] = (counts[r.arch.name]||0)+1);
    const filteredRows = archFilter === 'All archetypes' ? rows : rows.filter(r => r.arch.name === archFilter);
    return `${pageHeader('Employee Archetypes', 'AI-style archetypes blend universal strengths, role-specific craft, comments, and tenure to identify how talent shows up.')}
      <div class="card"><div class="filtersRow filtersRow--wide"><div class="filterField"><label class="muted small">Team</label><select id="archTeam"><option>All teams</option>${teams.map(t => `<option ${t===team?'selected':''}>${escapeHtml(t)}</option>`).join('')}</select></div><div class="filterField"><label class="muted small">Job family</label><select id="archJf"><option>All job families</option>${jobFamilies.map(t => `<option ${t===jf?'selected':''}>${escapeHtml(t)}</option>`).join('')}</select></div><div class="filterField"><label class="muted small">Archetype</label><select id="archSelect"><option>All archetypes</option>${archNames.map(n => `<option ${n===archFilter?'selected':''}>${escapeHtml(n)}</option>`).join('')}</select></div></div></div>
      <div class="archetypeGrid" style="margin-top:16px">${archNames.map(name => `<button class="archetypeCard ${archFilter===name?'archetypeCard--active':''}" data-arch="${escapeHtml(name)}" type="button" style="--arch:${catalog[name].color}"><div class="archetypeCard__name">${escapeHtml(name)}</div><div class="archetypeCard__count">${counts[name] || 0}</div><div class="archetypeCard__desc">${escapeHtml(catalog[name].desc)}</div></button>`).join('')}</div>
      <div class="card" style="margin-top:16px"><div class="hstack" style="justify-content:space-between"><div><div style="font-weight:900">People in this cut</div><div class="muted small" style="margin-top:6px">Sorted by archetype confidence so the strongest signals rise to the top.</div></div><div class="muted small">${filteredRows.length} people</div></div><table class="table" style="margin-top:12px"><thead><tr><th>Person</th><th>Archetype</th><th>Trajectory</th><th>Top strengths</th><th>Recommendation</th></tr></thead><tbody>${filteredRows.sort((a,b)=> b.arch.confidence-a.arch.confidence).map(({emp,arch,review,traj}) => `<tr class="archPersonRow" data-emp="${emp.id}" style="cursor:pointer"><td style="font-weight:900">${escapeHtml(emp.name)}<br/><span class="muted small">${escapeHtml(emp.team)} • ${escapeHtml(emp.title)} • ${emp.tenureYears.toFixed(1)}y</span></td><td><span class="badge">${escapeHtml(arch.name)}</span><br/><span class="muted small">Confidence ${arch.confidence}%</span></td><td><span class="badge">${escapeHtml(traj.name)}</span><br/><span class="muted small">Score ${traj.score}</span></td><td>${topAttributesByPoints(review.allocations).slice(0,2).map(id => `<span class="chip chip--mini">${escapeHtml(attrName(id))}</span>`).join('')} ${topJobSkillsByPoints(emp.jobFamily, review.jobAllocations).slice(0,1).map(id => `<span class="chip chip--mini">${escapeHtml(jobSkillName(emp.jobFamily,id))}</span>`).join('')}</td><td class="muted small">${escapeHtml(arch.recommendation)}</td></tr>`).join('')}</tbody></table></div>
      ${buildArchetypeAiSummary(rows)}`;
  }
  function wireArchetypes(query){ const teamSel=$('#archTeam'); const jfSel=$('#archJf'); const archSel=$('#archSelect'); function update(){ const params=new URLSearchParams(); if(teamSel&&teamSel.value!=='All teams') params.set('team', teamSel.value); if(jfSel&&jfSel.value!=='All job families') params.set('jf', jfSel.value); if(archSel&&archSel.value!=='All archetypes') params.set('arch', archSel.value); location.hash = '#/archetypes' + (params.toString() ? `?${params.toString()}` : ''); } [teamSel,jfSel,archSel].forEach(el=>el&&el.addEventListener('change', update)); $$('.archetypeCard').forEach(btn => btn.addEventListener('click', () => { const params = new URLSearchParams(); const arch=btn.dataset.arch; if(arch) params.set('arch', arch); location.hash = '#/archetypes?' + params.toString(); })); $$('.archPersonRow').forEach(row => row.addEventListener('click', () => openArchetypeDetail(row.dataset.emp))); }
  function openArchetypeDetail(empId){ const emp=getEmployee(empId); if(!emp) return; const arch=computeEmployeeArchetype(emp); const rev=getReview(emp.id); const prev=rev.previous; const traj=trajectoryProfile(emp); const body=`<div class="vstack"><div class="help"><b>${escapeHtml(emp.name)}</b><br/>${escapeHtml(arch.name)} • Confidence ${arch.confidence}% • ${traj.name}</div><div class="card card--flat"><div class="muted small" style="font-weight:900">AI rationale</div><div class="muted small" style="margin-top:8px">${escapeHtml(arch.rationale)} ${escapeHtml(arch.recommendation)}</div></div><div class="grid2"><div class="card card--flat"><div class="muted small" style="font-weight:900">Current cycle strengths</div><div style="margin-top:8px">${topAttributesByPoints(rev.allocations).map(id => `<span class="chip chip--mini">${escapeHtml(attrName(id))}</span>`).join('')} ${topJobSkillsByPoints(emp.jobFamily, rev.jobAllocations).map(id => `<span class="chip chip--mini">${escapeHtml(jobSkillName(emp.jobFamily,id))}</span>`).join('')}</div></div><div class="card card--flat"><div class="muted small" style="font-weight:900">Trajectory</div><div class="muted small" style="margin-top:8px">Previous cycle: ${escapeHtml(getRatingLevel(prev.ratingLevelId)?.label || '—')} • Current cycle: ${escapeHtml(getRatingLevel(rev.ratingLevelId)?.label || '—')} • ${escapeHtml(traj.desc)}</div></div></div></div>`; openModal({ title:'Archetype detail', bodyHtml:body, footerHtml:`<button class="btn btn--primary" id="mOk" type="button">Done</button>`}); $('#mOk').addEventListener('click', closeModal); }


  function viewTrajectory(query){
    const u = getCurrentUser(); const base = (u && u.role === 'HR') ? state.users.employees.slice() : (u ? orgReportsOf(u.id) : state.users.employees.slice());
    const teams = Array.from(new Set(base.map(e => e.team))).sort(); const jobFamilies = Array.from(new Set(base.map(e => e.jobFamily))).sort();
    const team = (query && query.get('team')) ? query.get('team') : 'All teams'; const jf = (query && query.get('jf')) ? query.get('jf') : 'All job families'; const trajFilter = (query && query.get('traj')) ? query.get('traj') : 'All trajectories';
    let emps = base.slice(); if(team !== 'All teams') emps = emps.filter(e => e.team === team); if(jf !== 'All job families') emps = emps.filter(e => e.jobFamily === jf);
    const rows = emps.map(emp => ({ emp, traj: trajectoryProfile(emp), arch: computeEmployeeArchetype(emp), review:getReview(emp.id) }));
    const counts = {}; rows.forEach(r => counts[r.traj.name] = (counts[r.traj.name]||0) + 1);
    const names = Object.keys(counts).sort((a,b)=> (counts[b]||0) - (counts[a]||0));
    const filtered = trajFilter === 'All trajectories' ? rows : rows.filter(r => r.traj.name === trajFilter);
    return `${pageHeader('Trajectory Score', 'A second AI layer that blends current rating, prior-cycle movement, and tenure to show who is accelerating, flat, or at risk.')}
      <div class="card"><div class="filtersRow filtersRow--wide"><div class="filterField"><label class="muted small">Team</label><select id="trajTeam"><option>All teams</option>${teams.map(t => `<option ${t===team?'selected':''}>${escapeHtml(t)}</option>`).join('')}</select></div><div class="filterField"><label class="muted small">Job family</label><select id="trajJf"><option>All job families</option>${jobFamilies.map(t => `<option ${t===jf?'selected':''}>${escapeHtml(t)}</option>`).join('')}</select></div><div class="filterField"><label class="muted small">Trajectory</label><select id="trajSelect"><option>All trajectories</option>${names.map(n => `<option ${n===trajFilter?'selected':''}>${escapeHtml(n)}</option>`).join('')}</select></div></div></div>
      <div class="trajectoryGrid" style="margin-top:16px">${names.map(name => `<button class="trajectoryCard ${trajFilter===name?'trajectoryCard--active':''}" data-traj="${escapeHtml(name)}" type="button"><div class="trajectoryCard__name">${escapeHtml(name)}</div><div class="trajectoryCard__count">${counts[name]||0}</div><div class="trajectoryCard__desc">${escapeHtml(filtered.length && filtered[0] && name===filtered[0].traj.name ? filtered[0].traj.desc : (rows.find(r => r.traj.name===name)?.traj.desc || ''))}</div></button>`).join('')}</div>
      <div class="card" style="margin-top:16px"><div class="hstack" style="justify-content:space-between"><div><div style="font-weight:900">People in this cut</div><div class="muted small" style="margin-top:6px">Click a person to see their archetype and trajectory context together.</div></div><div class="muted small">${filtered.length} people</div></div><table class="table" style="margin-top:12px"><thead><tr><th>Person</th><th>Trajectory</th><th>Archetype</th><th>Rating path</th><th>Top strengths</th></tr></thead><tbody>${filtered.sort((a,b)=> b.traj.score - a.traj.score).map(({emp,traj,arch,review}) => `<tr class="archPersonRow" data-emp="${emp.id}" style="cursor:pointer"><td style="font-weight:900">${escapeHtml(emp.name)}<br/><span class="muted small">${escapeHtml(emp.team)} • ${escapeHtml(emp.title)} • ${emp.tenureYears.toFixed(1)}y</span></td><td><span class="badge">${escapeHtml(traj.name)}</span><br/><span class="muted small">Score ${traj.score}</span></td><td><span class="badge">${escapeHtml(arch.name)}</span></td><td class="muted small">${escapeHtml(getRatingLevel(review.previous.ratingLevelId)?.label || '—')} → ${escapeHtml(getRatingLevel(review.ratingLevelId)?.label || '—')}</td><td>${topAttributesByPoints(review.allocations).slice(0,2).map(id => `<span class="chip chip--mini">${escapeHtml(attrName(id))}</span>`).join('')}</td></tr>`).join('')}</tbody></table></div>
      ${buildTrajectoryAiSummary(rows)}`;
  }
  function wireTrajectory(query){ const teamSel=$('#trajTeam'); const jfSel=$('#trajJf'); const trajSel=$('#trajSelect'); function update(){ const params=new URLSearchParams(); if(teamSel&&teamSel.value!=='All teams') params.set('team', teamSel.value); if(jfSel&&jfSel.value!=='All job families') params.set('jf', jfSel.value); if(trajSel&&trajSel.value!=='All trajectories') params.set('traj', trajSel.value); location.hash = '#/trajectory' + (params.toString() ? `?${params.toString()}` : ''); } [teamSel,jfSel,trajSel].forEach(el=>el&&el.addEventListener('change', update)); $$('.trajectoryCard').forEach(btn => btn.addEventListener('click', () => { const params = new URLSearchParams(); const traj=btn.dataset.traj; if(traj) params.set('traj', traj); location.hash = '#/trajectory?' + params.toString(); })); $$('.archPersonRow').forEach(row => row.addEventListener('click', () => openArchetypeDetail(row.dataset.emp))); }

  function getSampleAiQuestions(){
    return [
      'I want to build a new AI division at the firm. Do I have the right talent?',
      'Where are my biggest leadership gaps across the organization?',
      'Which teams are strongest in client-facing talent, and where are we thin on analytical depth?',
      'Who should I consider for internal mobility into product leadership roles?',
      'Who would be the best internal candidate to replace our current sales lead?'
    ];
  }
  function answerAiQuestion(question){
    const q = (question || '').toLowerCase();
    if(!q.trim()) return { title:'Try a question', html:`<div class="muted small">Use one of the sample prompts to see the demo respond with a narrative backed by the seeded data.</div>` };
    if(q.includes('sales lead')){
      const candidates = state.users.employees.filter(e => e.id !== 'u_m3').map(emp => {
        const rev=getReview(emp.id); const score=(Number(rev.allocations.customer||0)*3)+(Number(rev.allocations.influence||0)*3)+(Number(rev.allocations.execution||0)*2)+(Number(rev.allocations.leadership||0)*3)+(Number((rev.jobAllocations||{})['pipeline-creation']||0)*2)+(Number((rev.jobAllocations||{})['deal-strategy']||0)*2)+(Number((rev.jobAllocations||{})['executive-presence']||0)*2);
        return { emp, score, arch: computeEmployeeArchetype(emp), traj: trajectoryProfile(emp), rating:getRatingLevel(rev.ratingLevelId)?.label||'—' };
      }).sort((a,b)=> b.score-a.score).slice(0,5);
      return { title:'Best internal candidate to replace the current sales lead', html:`<div class="aiAnswer__section"><b>Best immediate successor to the current sales lead:</b> ${candidates[0]?.emp.name || '—'} (${candidates[0]?.emp.title || '—'}).</div><div class="aiAnswer__section"><b>Why:</b> The strongest candidates combine customer signal, influence, execution, leadership, and sales-specific craft such as deal strategy and executive presence. Top options: ${candidates.map(c => `${c.emp.name} (${c.rating}, ${c.arch.name}, ${c.traj.name})`).join(', ')}.</div><div class="aiAnswer__section"><b>Demo next step:</b> Use this view to show succession depth and identify whether the role needs a ready-now replacement or a 6–12 month development plan.</div>` };
    }
    if(q.includes('ai division') || (q.includes('ai') && q.includes('talent'))){
      const ranked = state.users.employees.map(emp => { const rev=getReview(emp.id); const score=(Number(rev.allocations.analytical||0)*3)+(Number(rev.allocations.improvement||0)*2)+(Number(rev.allocations.adaptability||0)*2)+(Number((rev.jobAllocations||{})['ml-application']||0)*3)+(Number((rev.jobAllocations||{})['data-modeling']||0)*2)+(Number((rev.jobAllocations||{})['system-design']||0)*2); return { emp, score, arch: computeEmployeeArchetype(emp) }; }).sort((a,b)=> b.score-a.score).slice(0,8);
      return { title:'AI division readiness', html:`<div class="aiAnswer__section"><b>Short answer:</b> You have a credible starting bench, but it is concentrated in Engineering and Data rather than distributed broadly across product leadership and go-to-market.</div><div class="aiAnswer__section"><b>Strongest internal nucleus:</b> ${ranked.slice(0,5).map(x => `${x.emp.name} (${x.emp.title}, ${x.arch.name})`).join(', ')}.</div><div class="aiAnswer__section"><b>Gaps to highlight in the demo:</b> Data governance, product leadership for AI offerings, and executive storytellers who can commercialize technical capability.</div>` };
    }
    if(q.includes('leadership gaps')){
      const summary = computeCapitalRowsGeneric(state.users.employees, state.attributes, (emp)=>getReview(emp.id).allocations, (emp)=>getReview(emp.id).totalPoints);
      const leadership = summary.rows.find(r => r.id === 'leadership');
      const people = state.users.employees.filter(e => ratingOrder(getReview(e.id).ratingLevelId) >= 4 && Number(getReview(e.id).allocations.leadership||0) >= 4).map(e => e.name).slice(0,5);
      return { title:'Leadership gap readout', html:`<div class="aiAnswer__section"><b>Leadership today:</b> ${leadership ? (leadership.share*100).toFixed(1) : '—'}% of universal strength capital with ${(leadership ? leadership.coveragePct*100 : 0).toFixed(0)}% coverage.</div><div class="aiAnswer__section"><b>Bench strength:</b> The clearest leadership bench currently comes from ${people.join(', ') || 'a small group of managers and emerging leaders'}.</div><div class="aiAnswer__section"><b>Where to focus:</b> Look at Product and Engineering for emerging-leader development and succession depth beyond the current managers.</div>` };
    }
    if(q.includes('client-facing') || q.includes('analytical depth')){
      const byTeam = ['Sales','Client Services','Strategy','Engineering','Product'].map(team => { const emps=state.users.employees.filter(e => e.team===team); const res=computeCapitalRowsGeneric(emps, state.attributes, (emp)=>getReview(emp.id).allocations, (emp)=>getReview(emp.id).totalPoints); return { team, customer: res.rows.find(r=>r.id==='customer')?.share||0, analytical: res.rows.find(r=>r.id==='analytical')?.share||0 }; });
      return { title:'Client-facing vs analytical depth', html:`<div class="aiAnswer__section"><b>Most client-facing teams:</b> ${byTeam.slice().sort((a,b)=> b.customer-a.customer).slice(0,3).map(x => `${x.team} (${(x.customer*100).toFixed(1)}% customer capital)`).join(', ')}.</div><div class="aiAnswer__section"><b>Strongest analytical depth:</b> ${byTeam.slice().sort((a,b)=> b.analytical-a.analytical).slice(0,3).map(x => `${x.team} (${(x.analytical*100).toFixed(1)}% analytical capital)`).join(', ')}.</div><div class="aiAnswer__section"><b>Interpretation:</b> The heatmap is the best way to show this contrast because it reveals whether the signal is broad across the whole team or concentrated in just a few people.</div>` };
    }
    if(q.includes('product leadership') || (q.includes('mobility') && q.includes('product'))){
      const role = (state.mobility?.jobs || []).find(j => /product manager/i.test(j.title)) || (state.mobility?.jobs || [])[0];
      const ranked = role ? scorePeopleForRole(role, state.users.employees.slice()).slice(0,6) : [];
      return { title:'Internal mobility into product leadership', html:`<div class="aiAnswer__section"><b>Best-fit internal candidates:</b> ${ranked.map(x => `${x.emp.name} (${x.emp.title}, ${x.score}% fit)`).join(', ')}.</div><div class="aiAnswer__section"><b>Why they rise:</b> They combine customer judgment, influence, execution, and the role-specific product skills such as roadmap judgment and cross-functional leadership.</div><div class="aiAnswer__section"><b>Suggested next step:</b> Use a stretch assignment or deputy role before a full transfer if the candidate is still lighter on people leadership.</div>` };
    }
    const summary = computeCapitalRowsGeneric(state.users.employees, state.attributes, (emp)=>getReview(emp.id).allocations, (emp)=>getReview(emp.id).totalPoints);
    return { title:'General organizational readout', html:`<div class="aiAnswer__section"><b>Most concentrated skills:</b> ${summary.rows.slice(0,3).map(r => `${r.name} ${(r.share*100).toFixed(1)}%`).join(', ')}.</div><div class="aiAnswer__section"><b>Most underweight skills:</b> ${summary.rows.slice().sort((a,b)=> a.delta-b.delta).slice(0,3).map(r => `${r.name} ${(r.share*100).toFixed(1)}%`).join(', ')}.</div><div class="aiAnswer__section"><b>Try asking:</b> “Who would replace our sales lead?”, “Do I have the right talent for an AI division?”, or “Where are leadership gaps?”</div>` };
  }
  function viewAiLab(query){ const prompts=getSampleAiQuestions(); const q=(query&&query.get('q')) ? decodeURIComponent(query.get('q')) : prompts[0]; const answer=answerAiQuestion(q); return `${pageHeader('Ask AI', 'A demo layer that lets leadership interrogate the review, archetype, compensation, and mobility data in natural language.')}
    <div class="card"><div class="muted small" style="margin-bottom:10px">Great demo prompts</div><div class="chips">${prompts.map(x => `<button class="chip aiPromptChip" data-q="${escapeHtml(encodeURIComponent(x))}" type="button">${escapeHtml(x)}</button>`).join('')}</div><div style="margin-top:14px"><label class="muted small">Ask a question</label><textarea id="aiQuestion">${escapeHtml(q)}</textarea></div><div class="hstack" style="justify-content:flex-end; margin-top:12px"><button class="btn btn--primary" id="aiRun" type="button">Ask AI</button></div></div><div class="card aiAnswer" style="margin-top:14px"><div class="aiAnswer__title">${escapeHtml(answer.title)}</div><div class="muted small" style="margin-top:6px">Demo mode: responses are generated from the seeded review, allocation, archetype, internal-mobility, and compensation data.</div><div class="aiAnswer__body" style="margin-top:14px">${answer.html}</div></div>`; }
  function wireAiLab(query){ const input=$('#aiQuestion'); const run=$('#aiRun'); function submit(){ const val=(input&&input.value||'').trim(); const params=new URLSearchParams(); if(val) params.set('q', encodeURIComponent(val)); location.hash = '#/ai-lab' + (params.toString() ? `?${params.toString()}` : ''); } if(run) run.addEventListener('click', submit); if(input) input.addEventListener('keydown', e => { if((e.metaKey||e.ctrlKey) && e.key==='Enter') submit(); }); $$('.aiPromptChip').forEach(ch => ch.addEventListener('click', () => { const q = ch.dataset.q ? decodeURIComponent(ch.dataset.q) : ''; const params = new URLSearchParams(); if(q) params.set('q', encodeURIComponent(q)); location.hash = '#/ai-lab?' + params.toString(); })); }

  function compPosition(emp){
    const c = emp.comp || {}; const base = Number(c.baseSalary||0); const min=Number(c.payBandMin||0); const mid=Number(c.payBandMid||0); const max=Number(c.payBandMax||0); const ratio = mid ? base/mid : 0; const rev=getReview(emp.id); const rating=ratingOrder(rev.ratingLevelId); const traj=trajectoryProfile(emp);
    let status='In band'; let rec='Maintain';
    if(base < min){ status='Below band'; rec = rating>=4 ? 'Underweight high performer — prioritize adjustment' : 'Below band — consider market correction'; }
    else if(base > max){ status='Above band'; rec = rating<=2 ? 'Overweight vs current signal — no increase' : 'Above band but supported'; }
    else if(ratio < 0.93 && rating>=4){ status='Underweight'; rec='High performer under market midpoint'; }
    else if(ratio > 1.07 && rating<=2){ status='Overweight'; rec='Comp ahead of current performance signal'; }
    else if(traj.name === 'New employee rapidly improving' && ratio < 0.97){ status='Watch list'; rec='Rapidly improving new hire — watch for compression'; }
    return { ratio, status, recommendation: rec, targetRaise: status==='Underweight' || status==='Below band' ? '6–10%' : status==='Watch list' ? '4–6%' : status==='Overweight' ? '0–2%' : '2–4%' };
  }
  function viewPayReview(){
    ensureExtendedNav();
    const u=getCurrentUser(); const base=(u&&u.role==='HR') ? state.users.employees.slice() : (u ? orgReportsOf(u.id) : state.users.employees.slice());
    const teams=Array.from(new Set(base.map(e=>e.team))).sort(); const families=Array.from(new Set(base.map(e=>e.jobFamily))).sort();
    return `${pageHeader('Pay Review', 'Compare compensation to pay bands, performance, and trajectory so pay decisions are easier to calibrate.')}
      <div class="card"><div class="filtersRow filtersRow--wide"><div class="filterField"><label class="muted small">Team</label><select id="payTeam"><option>All teams</option>${teams.map(t => `<option>${escapeHtml(t)}</option>`).join('')}</select></div><div class="filterField"><label class="muted small">Job family</label><select id="payFamily"><option>All job families</option>${families.map(t => `<option>${escapeHtml(t)}</option>`).join('')}</select></div><div class="filterField"><label class="muted small">Pay posture</label><select id="payStatus"><option>All statuses</option><option>Underweight</option><option>Below band</option><option>Watch list</option><option>In band</option><option>Overweight</option><option>Above band</option></select></div></div></div><div id="payDashboard"></div>`;
  }
  function payDashboardHtml({ team, family, status }){
    const u=getCurrentUser(); let emps=(u&&u.role==='HR') ? state.users.employees.slice() : (u ? orgReportsOf(u.id) : state.users.employees.slice());
    if(team !== 'All teams') emps = emps.filter(e => e.team===team); if(family !== 'All job families') emps = emps.filter(e => e.jobFamily===family);
    const rows = emps.map(emp => ({ emp, review:getReview(emp.id), comp:compPosition(emp), traj:trajectoryProfile(emp) }));
    const filtered = status === 'All statuses' ? rows : rows.filter(r => r.comp.status === status);
    const under = filtered.filter(r => ['Underweight','Below band','Watch list'].includes(r.comp.status));
    const over = filtered.filter(r => ['Overweight','Above band'].includes(r.comp.status));
    const highPerfUnder = filtered.filter(r => ratingOrder(r.review.ratingLevelId) >= 4 && ['Underweight','Below band'].includes(r.comp.status));
    return `<div class="kpis" style="margin-top:16px"><div class="kpiCard"><div class="kpiCard__label">People in view</div><div class="kpiCard__value">${filtered.length}</div><div class="kpiCard__sub">Filtered compensation population.</div></div><div class="kpiCard"><div class="kpiCard__label">Underweight / below band</div><div class="kpiCard__value">${under.length}</div><div class="kpiCard__sub">Potential market or performance corrections.</div></div><div class="kpiCard"><div class="kpiCard__label">High performers underweight</div><div class="kpiCard__value">${highPerfUnder.length}</div><div class="kpiCard__sub">Best place to start pay calibration.</div></div><div class="kpiCard"><div class="kpiCard__label">Overweight / above band</div><div class="kpiCard__value">${over.length}</div><div class="kpiCard__sub">Cases to inspect before broad increases.</div></div></div><div class="card" style="margin-top:16px"><div style="font-weight:900">Compensation calibration</div><div class="muted small" style="margin-top:6px">Pairs pay band position with performance and trajectory so recommendation logic feels grounded.</div><table class="table" style="margin-top:12px"><thead><tr><th>Person</th><th>Compensation</th><th>Band</th><th>Rating</th><th>Trajectory</th><th>Readout</th></tr></thead><tbody>${filtered.map(({emp,review,comp,traj}) => `<tr><td style="font-weight:900">${escapeHtml(emp.name)}<br/><span class="muted small">${escapeHtml(emp.team)} • ${escapeHtml(emp.title)} • ${escapeHtml(emp.level||'')}</span></td><td><div style="font-family:var(--mono)">$${Number(emp.comp.baseSalary||0).toLocaleString()}</div><div class="muted small">Compa-ratio ${(comp.ratio*100).toFixed(0)}%</div></td><td class="muted small">$${Number(emp.comp.payBandMin||0).toLocaleString()} – $${Number(emp.comp.payBandMax||0).toLocaleString()}<br/>Midpoint $${Number(emp.comp.payBandMid||0).toLocaleString()}</td><td><span class="badge">${escapeHtml(getRatingLevel(review.ratingLevelId)?.label || '—')}</span></td><td><span class="badge">${escapeHtml(traj.name)}</span><br/><span class="muted small">Score ${traj.score}</span></td><td><div><span class="${['Underweight','Below band','Watch list'].includes(comp.status) ? 'badge badge--warn' : ['Overweight','Above band'].includes(comp.status) ? 'badge badge--danger' : 'badge badge--ok'}">${escapeHtml(comp.status)}</span></div><div class="muted small" style="margin-top:6px">${escapeHtml(comp.recommendation)} • Suggested action ${comp.targetRaise}</div></td></tr>`).join('')}</tbody></table></div>`;
  }
  function wirePayReview(){ const team=$('#payTeam'); const family=$('#payFamily'); const status=$('#payStatus'); function rerender(){ $('#payDashboard').innerHTML = payDashboardHtml({ team: team.value, family: family.value, status: status.value }); } [team,family,status].forEach(el => el && el.addEventListener('change', rerender)); rerender(); }

  function render(){
    ensureExtendedNav();
    setHeader();
    wireUserSwitch();
    document.documentElement.dataset.appReady = '1';
    window.__APP_BOOT_OK__ = true;
    const { route, param, query } = parseHash();
    setActiveNav(route);
    const content = $('#content');
    if(route === '/my-team'){ content.innerHTML = viewMyTeam(query); wireMyTeam(query); return; }
    if(route === '/my-reviews'){ content.innerHTML = viewMyReviews(query); wireMyReviews(query); return; }
    if(route === '/review'){ content.innerHTML = viewReview(param, query); wireReview(param, query); return; }
    if(route === '/employee'){ content.innerHTML = viewEmployee(param); wireEmployee(param); return; }
    if(route === '/calibration'){ content.innerHTML = viewCalibration(); wireCalibration(); return; }
    if(route === '/insights'){ content.innerHTML = viewInsights(); wireInsights(); return; }
    if(route === '/job-family-insights'){ content.innerHTML = viewJobFamilyInsights(); wireJobFamilyInsights(); return; }
    if(route === '/mobility'){ content.innerHTML = viewMobility(query); wireMobility(query); return; }
    if(route === '/archetypes'){ content.innerHTML = viewArchetypes(query); wireArchetypes(query); return; }
    if(route === '/trajectory'){ content.innerHTML = viewTrajectory(query); wireTrajectory(query); return; }
    if(route === '/ai-lab'){ content.innerHTML = viewAiLab(query); wireAiLab(query); return; }
    if(route === '/pay-review'){ content.innerHTML = viewPayReview(); wirePayReview(); return; }
    if(route === '/admin'){ content.innerHTML = viewAdmin(); wireAdmin(); return; }
    content.innerHTML = notFound();
  }

  function runSelfTests(){
    try{
      const errs = []; const emps = state.users?.employees || [];
      if(emps.length !== 50) errs.push(`Expected 50 demo employees, found ${emps.length}.`);
      emps.forEach(e => { const rev=getReview(e.id); if(!rev) errs.push(`Missing review for ${e.name}`); else if(validateReview(rev).length) errs.push(`Validation failed for ${e.name}: ${validateReview(rev)[0].msg}`); if(!getJobSkillCatalog(e.jobFamily).length) errs.push(`Missing job skill catalog for ${e.jobFamily}`); if(!(e.comp && e.comp.baseSalary)) errs.push(`Missing comp data for ${e.name}`); });
      if(!String(viewInsights()).includes('Org Insights')) errs.push('Insights failed.');
      if(!String(viewJobFamilyInsights()).includes('Job Family Insights')) errs.push('Job Family Insights failed.');
      if(!String(viewPayReview()).includes('Pay Review')) errs.push('Pay Review failed.');
      if(!String(viewArchetypes(new URLSearchParams())).includes('Employee Archetypes')) errs.push('Archetypes failed.');
      if(!String(viewTrajectory(new URLSearchParams())).includes('Trajectory Score')) errs.push('Trajectory failed.');
      if(!String(viewAiLab(new URLSearchParams())).includes('Ask AI')) errs.push('Ask AI failed.');
      if(!String(answerAiQuestion('Who would be the best internal candidate to replace our current sales lead?').html).includes('sales lead')) errs.push('Sales lead AI answer failed.');
      if(errs.length){ console.error('Self tests failed', errs); showFatal(new Error('Self-test failed: ' + errs.slice(0,4).join(' | '))); }
      else console.info('Self tests: PASS');
    }catch(e){ console.error('Self tests crashed', e); showFatal(e); }
  }

})();