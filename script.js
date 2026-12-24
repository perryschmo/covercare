(() => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const toggle = $('.nav-toggle');
  const nav = $('.nav');
  toggle?.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(open));
  });
  $$('.nav a').forEach(link => link.addEventListener('click', () => {
    nav?.classList.remove('open');
    toggle?.setAttribute('aria-expanded', 'false');
  }));
  const year = $('#year'); if (year) year.textContent = new Date().getFullYear();

  $$('.nav-drop-btn').forEach((button) => {
    button.addEventListener('click', () => {
      const drop = button.closest('.nav-drop');
      const open = drop.classList.toggle('open');
      button.setAttribute('aria-expanded', String(open));
    });
  });

  const wizard = $('#service-wizard');
  const form = $('#guided-form');
  if (!wizard || !form) return;
  const selectedService = $('#selected-service');
  const serviceName = $('#wizard-service-name');
  const questionHost = $('#dynamic-question');
  const progress = $('#wizard-progress');
  const stepCount = $('#wizard-step-count');
  const stepCaption = $('#wizard-step-caption');
  const detailsPanel = $('#wizard-details');
  const contactPanel = $('#wizard-contact');
  const reviewPanel = $('#wizard-review');
  const status = $('#wizard-status');
  const nextQuestion = $('#question-next');
  const backQuestion = $('#question-back');
  const answerFields = $('#answer-fields');
  let questions = [];
  let questionIndex = 0;
  let step = 1;
  const answers = {};

  // Phase 1 questionnaires. Each question has a stable `name` so answers can map
  // to Housecall Pro pricing forms later without reworking the flow.
  const VAULT_LIDS=['Aluminum lid','Wooden bench','Small removable stones or tiles (smaller than 2 ft. × 2 ft.)','Large removable stones or tiles (2 ft. × 2 ft. or larger)','Other type of lid','I’m not sure'];
  const VAULT_HINT='This is the covering over the compartment where your automatic pool cover rolls up.';
  const INSTALL='New System Installations';
  const sets = {
    'Pool Cover Cleaning & Maintenance': [
      q('covers','What would you like cleaned and serviced?',['Automatic pool cover','Automatic spa cover','Manual spa cover','Additional pool cover'],{multi:true,hint:'Select all that apply.'}),
      q('cover_size','What is the approximate size of your pool cover?',['Spa (100 sq. ft. or less)','Small / Medium (101–500 sq. ft.)','Standard (501–900 sq. ft.)','Large (901–1,200 sq. ft.)','Oversized (Over 1,200 sq. ft.)','I’m not sure'],{hint:'Multiply the approximate width by the length of your cover. For example, 20 ft. × 42 ft. = 840 sq. ft.',note:'If you have multiple covers, please select the size of your largest cover and include any additional cover dimensions in the comments section.'}),
      q('vault_lid','What type of vault lid do you have?',VAULT_LIDS,{hint:VAULT_HINT,skipIf:a=>{const c=a.covers||[];return c.length>0&&c.every(x=>x==='Manual spa cover');}})
    ],
    'Midyear Basic Cover Cleaning': [
      q('recent_full','Have you had Pool Cover Cleaning & Maintenance with Cover Care in the past 12 months?',['Yes, within the past 12 months','I’m not sure','No']),
      q('vault_condition','How does the cover vault look?',['Reasonably clean','Some leaves or dirt','Full of leaves, mud, or debris','I can’t see the vault'])
    ],
    'Pool Cover Repairs': [
      q('repair_issues','What issues have you noticed with your pool cover?',['Cover won’t move','Cover is ripped along the edge','Cover has a hole, tear or water leak','Cover moves unevenly or only one side moves','Cover operates roughly or makes unusual noises','Something else / I’m not sure'],{multi:true,hint:'Select all that apply.',note:'For your safety and to prevent further damage, please do not operate a malfunctioning pool cover to answer these questions.'}),
      q('vault_lid','What type of vault lid do you have?',VAULT_LIDS,{hint:VAULT_HINT})
    ],
    'Replacement Pool Covers': [
      q('replace_what','What are you looking to replace?',['Pool cover fabric only',{label:'Entire automatic pool cover system',goto:INSTALL},{label:'I’m installing a pool cover for the first time',goto:INSTALL},'I’m not sure']),
      q('additional_cover','Do you have another cover at this property that needs replacing?',['No, just one cover','Yes, an additional pool cover','Yes, a spa cover'])
    ],
    [INSTALL]: [
      q('project_stage','Which best describes your project?',['Planning a new pool','New pool currently under construction','Remodeling an existing pool','Adding an automatic cover to an existing pool','Replacing or upgrading an existing automatic cover system','Just gathering information'])
    ],
    'Property Management Partnership': [
      q('company_type','What type of properties do you manage?',['Single-family homes','Multi-family / HOA communities','Luxury or vacation properties','A mix of property types']),
      q('property_volume','About how many properties may need support?',['1–5','6–20','21–50','More than 50','Varies'],{required:false}),
      q('partnership_need','What kind of support are you looking for?',['Routine maintenance','Repairs and troubleshooting','Ongoing service partner','A combination of services'])
    ],
    'Pool Builder / Contractor Partnership': [
      q('partner_role','Which best describes your business?',['Pool builder','General contractor','Landscape / design professional','Other trade partner']),
      q('project_volume','How often might you need pool cover support?',['Occasional projects','A few projects per year','Monthly / ongoing','Still exploring'],{required:false}),
      q('partner_interest','What are you interested in?',['New system installation subcontracting','Replacement covers','Service and repair support','A combination'])
    ],
    'Covered Club Interest': [
      q('plan_interest','What would you like to know about the Covered Club Protection Plan?',['Member pricing','Regularly scheduled service','Other plan benefits','I’d like someone to explain the options'])
    ]
  };
  // Project-type services ask about timing instead of a service window.
  const PROJECT_SERVICES=['Replacement Pool Covers',INSTALL];
  const WINDOW_OPTIONS=['As soon as possible','This week','Next week','I’m flexible'];
  const PROJECT_OPTIONS=['As soon as possible','Within 1–3 months','In 3–6 months','More than 6 months from now','Just gathering information'];
  function q(name,label,options,opts={}){
    return {name,label,required:opts.required!==false,multi:!!opts.multi,hint:opts.hint||'',note:opts.note||'',skipIf:opts.skipIf,
      options:options.map(o=>typeof o==='string'?{label:o}:o)};
  }
  function escapeHtml(value){return String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
  function activeQuestions(){return questions.filter(item=>!(item.skipIf&&item.skipIf(answers)));}
  function hasAnswer(item){const v=answers[item.name];return Array.isArray(v)?v.length>0:!!v;}
  function answerText(item){const v=answers[item.name];return Array.isArray(v)?v.join(', '):v;}
  function renderQuestion(){
    const list=activeQuestions();
    if(questionIndex>=list.length) questionIndex=list.length-1;
    const item=list[questionIndex];
    const current=answers[item.name];
    const type=item.multi?'checkbox':'radio';
    const isChecked=label=>item.multi?(current||[]).includes(label):current===label;
    questionHost.innerHTML=`<fieldset class="question-block"><legend>${escapeHtml(item.label)}</legend>${item.hint?`<p class="question-hint">${escapeHtml(item.hint)}</p>`:''}<div class="choice-grid">${item.options.map(option=>`<label class="choice-option${item.multi?' is-multi':''}"><input type="${type}" name="${item.name}" value="${escapeHtml(option.label)}" ${isChecked(option.label)?'checked':''}><span><i class="radio-dot"></i>${escapeHtml(option.label)}</span></label>`).join('')}</div>${item.note?`<p class="question-note">${escapeHtml(item.note)}</p>`:''}</fieldset>`;
    $$('input',questionHost).forEach(input=>input.addEventListener('change',()=>{
      answers[item.name]=item.multi?$$('input:checked',questionHost).map(el=>el.value):input.value;
      nextQuestion.disabled=item.required&&!hasAnswer(item);
    }));
    nextQuestion.disabled=item.required&&!hasAnswer(item);
    backQuestion.disabled=questionIndex===0;
    nextQuestion.innerHTML=questionIndex===list.length-1?'Continue <span>→</span>':'Next Question <span>→</span>';
    progress.style.width=`${(questionIndex+1)/(list.length+2)*100}%`;
    stepCount.textContent=`Question ${questionIndex+1} of ${list.length}`;
    stepCaption.textContent='';
  }
  function setStep(value, scroll){
    step=value;
    detailsPanel.hidden=value!==1; contactPanel.hidden=value!==2; reviewPanel.hidden=value!==3;
    if(value===2){progress.style.width='82%';stepCount.textContent='Your details';stepCaption.textContent='How to reach you';}
    if(value===3){progress.style.width='100%';stepCount.textContent='Review';stepCaption.textContent='One last look before sending';}
    if(value===1) renderQuestion();
    status.textContent='';
    if(scroll!==false) wizard.scrollIntoView({behavior:'smooth',block:'start'});
  }
  function setTimingQuestion(service){
    const project=PROJECT_SERVICES.includes(service);
    $('#window-label-text').textContent=project?'When are you looking to complete this project? *':'Preferred service window *';
    const select=form.elements.window;
    select.innerHTML=`<option value="">Choose one</option>${(project?PROJECT_OPTIONS:WINDOW_OPTIONS).map(o=>`<option>${escapeHtml(o)}</option>`).join('')}`;
  }
  function chooseService(service, scroll){
    selectedService.value=service; serviceName.textContent=service; $$('.service-tile').forEach(t=>t.classList.toggle('is-selected',t.dataset.service===service));
    questions=sets[service] || [q('request_type','What can we help you with?',['Cleaning or maintenance','A repair','A replacement cover','A new installation','Business partnership'])];
    questionIndex=0; Object.keys(answers).forEach(key=>delete answers[key]);
    answerFields.innerHTML='';
    setTimingQuestion(service);
    setStep(1, scroll);
  }
  $$('[data-service]').forEach(link=>link.addEventListener('click',()=>chooseService(link.dataset.service)));
  const preset=new URLSearchParams(location.search).get('service');
  if(preset) chooseService(preset, false);
  else if($('.service-tile')) chooseService($('.service-tile').dataset.service, false);
  $('#change-service')?.addEventListener('click',()=>{
    const services=$('.service-picks');
    services?.scrollIntoView({behavior:'smooth'});
  });
  nextQuestion?.addEventListener('click',()=>{
    const list=activeQuestions();
    const item=list[questionIndex];
    if(item.required && !hasAnswer(item)) return;
    const jump=!item.multi && item.options.find(o=>o.label===answers[item.name] && o.goto);
    if(jump){
      chooseService(jump.goto);
      status.className='form-status';
      status.textContent='That sounds like a new system, so we’ve moved you to the New Pool Cover System questions.';
      return;
    }
    if(questionIndex<list.length-1){questionIndex++;renderQuestion();}
    else setStep(2);
  });
  backQuestion?.addEventListener('click',()=>{if(questionIndex>0){questionIndex--;renderQuestion();}});
  $('#back-questions')?.addEventListener('click',()=>setStep(1));
  $('#back-contact')?.addEventListener('click',()=>setStep(2));
  const REQUEST_INBOX = 'info@cover-care.com';
  // FormSubmit alias for REQUEST_INBOX, so the address isn't exposed in the request.
  const FORMSUBMIT_ID = '4b2a9eb2ef82969aefbf6108281ec2dc';
  const CONFIRMATION='<b class="confirm-title">Thank you for contacting Cover Care!</b><span>We’ve received your service request. A member of our team will contact you to review your service needs, discuss pricing and arrange an appointment.</span><span>If you have any questions or need immediate assistance, please call or text us at <a href="tel:+18189341812">(818) 934-1812</a>.</span>';
  let sending = false;
  function requestRows(){
    const rows=[['Service',selectedService.value],...activeQuestions().filter(hasAnswer).map(item=>[item.label,answerText(item)]),[$('#window-label-text').textContent.replace(' *',''),form.elements.window.value],['Name',form.elements.name.value.trim()],['Phone',form.elements.phone.value.trim()],['Email',form.elements.email.value.trim()],['Service address',serviceAddress()]];
    if(form.elements.message.value.trim()) rows.push(['Additional details',form.elements.message.value.trim()]);
    return rows;
  }
  function serviceAddress(){
    const street=form.elements.street.value.trim();
    const cityZip=`${form.elements.city.value.trim()}, CA ${form.elements.zip.value.trim()}`;
    return street?`${street}, ${cityZip}`:cityZip;
  }
  function mailtoFallback(rows){
    const subject=`Cover Care request: ${selectedService.value}`;
    const body=rows.map(([label,value])=>`${label}: ${value}`).join('\n');
    return `mailto:${REQUEST_INBOX}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }
  $('#to-review')?.addEventListener('click',()=>{
    const required=$$('[required]',contactPanel);
    const invalid=required.find(el=>!el.checkValidity());
    if(invalid){invalid.reportValidity();return;}
    $('#review-summary').innerHTML=requestRows().map(([label,value])=>`<div><span>${escapeHtml(label)}</span><b>${escapeHtml(value)}</b></div>`).join('');
    setStep(3);
  });
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    if(sending) return;
    const consent=form.elements.contact_consent;
    if(!consent.checked){consent.reportValidity();return;}
    if(!selectedService.value){
      status.className='form-status is-error';
      status.textContent='Choose a service before sending.';
      return;
    }
    if(form.elements._honey?.value){
      status.className='form-status is-sent';
      status.innerHTML=CONFIRMATION;
      return;
    }
    const rows=requestRows();
    const submitButton=form.querySelector('[type="submit"]');
    sending=true;
    submitButton.disabled=true;
    status.className='form-status';
    status.textContent='Sending your request…';
    try{
      const response=await fetch(`https://formsubmit.co/ajax/${FORMSUBMIT_ID}`,{
        method:'POST',
        headers:{'Content-Type':'application/json',Accept:'application/json'},
        body:JSON.stringify({
          _subject:`Cover Care request: ${selectedService.value} — ${form.elements.name.value.trim()}`,
          _template:'table',
          _captcha:'false',
          _replyto:form.elements.email.value.trim(),
          service:selectedService.value,
          name:form.elements.name.value.trim(),
          phone:form.elements.phone.value.trim(),
          email:form.elements.email.value.trim(),
          preferred_window:form.elements.window.value,
          street:form.elements.street.value.trim(),
          city:form.elements.city.value.trim(),
          zip:form.elements.zip.value.trim(),
          additional_details:form.elements.message.value.trim(),
          request_details:rows.map(([label,value])=>`${label}: ${value}`).join('\n')
        })
      });
      const data=await response.json().catch(()=>({}));
      if(!response.ok || String(data.success)==='false') throw new Error(data.message || 'not delivered');
      status.className='form-status is-sent';
      status.innerHTML=CONFIRMATION;
      $$('button, input, select, textarea', form).forEach(el=>{el.disabled=true;});
    }catch(error){
      sending=false;
      submitButton.disabled=false;
      status.className='form-status is-error';
      status.innerHTML=`Your request did not go through, so nothing was delivered yet. <a href="${mailtoFallback(rows)}">Email this request to our team</a>, or try sending again.`;
    }
    status.scrollIntoView({behavior:'smooth',block:'center'});
  });
})();
