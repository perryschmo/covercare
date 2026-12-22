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

  const sets = {
    'Pool Cover Cleaning & Maintenance': [
      q('cover_condition','How is your cover doing?',['Looks good — due for routine service','Could use a thorough cleaning','Dirty, stained or has debris buildup','Not sure — I’d like it checked']),
      q('cover_type','What kind of cover do you have?',['Automatic safety cover','Manual cover','Not sure']),
      q('last_service','When was it last serviced?',['Within the last year','1–2 years ago','More than 2 years ago','I’m not sure'],false)
    ],
    'Midyear Basic Cover Cleaning': [
      q('recent_full','Have you had Pool Cover Cleaning & Maintenance with Cover Care in the past 12 months?',['Yes, within the past 12 months','I’m not sure','No']),
      q('vault_condition','How does the cover vault look?',['Reasonably clean','Some leaves or dirt','Full of leaves, mud, or debris','I can’t see the vault'])
    ],
    'Pool Cover Repairs': [
      q('repair_issue','What seems to be happening?',['Cover won’t open or close','Cover moves unevenly or gets stuck','Tears, holes or fabric damage','Track, rope or hardware issue','Motor or switch issue','Something else / not sure']),
      q('cover_operable','Can the cover still move?',['Yes, but not smoothly','Only part way','No, it is stuck','Not sure']),
      q('repair_timing','How soon do you need help?',['As soon as possible','Within the next few weeks','Just looking for guidance'],false)
    ],
    'Replacement Pool Covers': [
      q('replacement_reason','Why are you considering a replacement?',['Fabric is worn or damaged','The cover is aging','I’m interested in upgrading','I recently purchased the property','Other / not sure']),
      q('pool_size','How would you describe your pool size?',['Small / compact','Average residential pool','Large pool','Custom or unusual shape','Not sure'],false),
      q('existing_system','Does the pool already have an automatic cover system?',['Yes','No','Not sure'])
    ],
    'New System Installations': [
      q('project_stage','Where are you in your project?',['Planning a new pool','Pool is under construction','Existing pool — exploring options','Ready to discuss installation']),
      q('pool_type','What best describes the pool?',['New residential pool','Existing residential pool','Commercial / community pool','Not sure yet']),
      q('pool_shape','How would you describe the pool shape?',['Rectangle','Freeform / curved','Custom shape','Not sure'],false)
    ],
    'Property Management Partnership': [
      q('company_type','What type of properties do you manage?',['Single-family homes','Multi-family / HOA communities','Luxury or vacation properties','A mix of property types']),
      q('property_volume','About how many properties may need support?',['1–5','6–20','21–50','More than 50','Varies'],false),
      q('partnership_need','What kind of support are you looking for?',['Routine maintenance','Repairs and troubleshooting','Ongoing service partner','A combination of services'])
    ],
    'Pool Builder / Contractor Partnership': [
      q('partner_role','Which best describes your business?',['Pool builder','General contractor','Landscape / design professional','Other trade partner']),
      q('project_volume','How often might you need pool cover support?',['Occasional projects','A few projects per year','Monthly / ongoing','Still exploring'],false),
      q('partner_interest','What are you interested in?',['New system installation subcontracting','Replacement covers','Service and repair support','A combination'])
    ],
    'Covered Club Interest': [
      q('plan_interest','What would you like to know about the Covered Club Protection Plan?',['Member pricing','Regularly scheduled service','Other plan benefits','I’d like someone to explain the options'])
    ]
  };
  function q(name,label,options,required=true){return {name,label,options,required};}
  function escapeHtml(value){return String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
  function renderQuestion(){
    const item=questions[questionIndex];
    const selected=answers[item.name] || '';
    questionHost.innerHTML=`<fieldset class="question-block"><legend>${escapeHtml(item.label)}${item.required?' *':''}</legend><div class="choice-grid">${item.options.map(option=>`<label class="choice-option"><input type="radio" name="${item.name}" value="${escapeHtml(option)}" ${selected===option?'checked':''}><span><i class="radio-dot"></i>${escapeHtml(option)}</span></label>`).join('')}</div></fieldset>`;
    $$('input[type="radio"]',questionHost).forEach(input=>input.addEventListener('change',()=>{answers[item.name]=input.value; nextQuestion.disabled=false;}));
    nextQuestion.disabled=item.required && !selected;
    backQuestion.disabled=questionIndex===0;
    nextQuestion.innerHTML=questionIndex===questions.length-1?'Continue <span>→</span>':'Next question <span>→</span>';
    progress.style.width=`${(questionIndex+1)/(questions.length+2)*100}%`;
    stepCount.textContent=`Question ${questionIndex+1} of ${questions.length}`;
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
  function chooseService(service, scroll){
    selectedService.value=service; serviceName.textContent=service; $$('.service-tile').forEach(t=>t.classList.toggle('is-selected',t.dataset.service===service));
    questions=sets[service] || [q('request_type','What can we help you with?',['Cleaning or maintenance','A repair','A replacement cover','A new installation','Business partnership'])];
    questionIndex=0; Object.keys(answers).forEach(key=>delete answers[key]);
    answerFields.innerHTML='';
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
    const item=questions[questionIndex];
    if(item.required && !answers[item.name]) return;
    if(questionIndex<questions.length-1){questionIndex++;renderQuestion();}
    else setStep(2);
  });
  backQuestion?.addEventListener('click',()=>{if(questionIndex>0){questionIndex--;renderQuestion();}});
  $('#back-questions')?.addEventListener('click',()=>setStep(1));
  $('#back-contact')?.addEventListener('click',()=>setStep(2));
  const REQUEST_INBOX = 'info@cover-care.com';
  let sending = false;
  function requestRows(){
    const rows=[['Service',selectedService.value],...questions.filter(item=>answers[item.name]).map(item=>[item.label,answers[item.name]]),['Preferred window',form.elements.window.value],['Name',form.elements.name.value.trim()],['Phone',form.elements.phone.value.trim()],['Email',form.elements.email.value.trim()],['Pool city / ZIP',form.elements.location.value.trim()]];
    if(form.elements.message.value.trim()) rows.push(['Additional details',form.elements.message.value.trim()]);
    return rows;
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
      status.textContent='Your request was sent. We’ll follow up to confirm a time.';
      return;
    }
    const rows=requestRows();
    const submitButton=form.querySelector('[type="submit"]');
    sending=true;
    submitButton.disabled=true;
    status.className='form-status';
    status.textContent='Sending your request…';
    try{
      const response=await fetch(`https://formsubmit.co/ajax/${REQUEST_INBOX}`,{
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
          location:form.elements.location.value.trim(),
          additional_details:form.elements.message.value.trim(),
          request_details:rows.map(([label,value])=>`${label}: ${value}`).join('\n')
        })
      });
      const data=await response.json().catch(()=>({}));
      if(!response.ok || String(data.success)==='false') throw new Error(data.message || 'not delivered');
      status.className='form-status is-sent';
      status.textContent=`Your request was sent. We’ll follow up at ${form.elements.phone.value.trim()} or ${form.elements.email.value.trim()} to confirm a time.`;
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
