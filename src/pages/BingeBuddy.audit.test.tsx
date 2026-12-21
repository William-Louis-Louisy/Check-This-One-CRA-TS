import { vi, type Mock } from "vitest";
import React, { useState } from 'react';
import { act, render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route, useNavigate } from 'react-router';
import axios from 'axios';
import BingeBuddy from './BingeBuddy';
import { AppContext, defaultBuddyForm } from '../contexts/AppContext';

vi.mock('axios');
vi.mock('../components/Common/LazyImage',()=>({__esModule:true,default:()=>null}));
const get=axios.get as Mock;
const requests=()=>get.mock.calls.filter(([url])=>url.includes('/discover/'));
vi.stubEnv("REACT_APP_TMDB_API_KEY", 'fixture-only');
function Detail() {
  const navigate = useNavigate();
  return <button onClick={() => navigate(-1)}>Retour aux résultats</button>;
}

function mount(initialStep=6, initialPage=1, initialForm={...defaultBuddyForm,type:'movie'},lang='fr'){
  function Fixture(){
    const [currentStep,setCurrentStep]=useState(initialStep);
    const [isFinished,setIsFinished]=useState(false);
    const [page,setPage]=useState(initialPage);
    const [results,setResults]=useState([]);
    const [totalPages,setTotalPages]=useState(0);
    const [totalResults,setTotalResults]=useState(0);
    const [buddyForm,setBuddyForm]=useState(initialForm);
    return <AppContext.Provider value={{lang,darkMode:false,currentStep,setCurrentStep,isFinished,setIsFinished,page,setPage,results,setResults,totalPages,setTotalPages,totalResults,setTotalResults,buddyForm,setBuddyForm} as any}>
      <MemoryRouter><Routes><Route path='/' element={<BingeBuddy/>}/><Route path='/movieDetails/:id' element={<Detail/>}/></Routes></MemoryRouter>
    </AppContext.Provider>;
  }
  return render(<Fixture/>);
}
beforeEach(()=>{
  get.mockReset();
  get.mockImplementation((url, opts)=>{
    if(url.includes('/discover/')){
      return Promise.resolve({data:{results:[{id:10}],total_pages:2,total_results:2}});
    }
    if(url.includes('/genre/'))return Promise.resolve({data:{genres:[{id:28,name:'Action'}]}});
    return Promise.resolve({data:{results:[{provider_id:opts.params.watch_region==='FR'?71:12,provider_name:'FixturePlatform',logo_path:'/mock.png'}]}});
  });
});

test('une validation ne lance qu’une requête',async()=>{
  mount();
  fireEvent.click(screen.getByRole('button',{name:'Terminer'}));
  await screen.findByRole('link');
  expect(requests()).toHaveLength(1);
});
test('les nouvelles recommandations repartent de la page 1',async()=>{
  mount(6,2);
  fireEvent.click(screen.getByRole('button',{name:'Terminer'}));
  await screen.findByRole('link');
  expect(requests()[0][1].params.page).toBe(1);
});
test('l’erreur fournisseur affiche un message et permet de réessayer',async()=>{
  const base=get.getMockImplementation();
  let fails=true;
  get.mockImplementation((url,opts)=>url.includes('/discover/')&&fails?Promise.reject(new Error('fixture offline')):base(url,opts));
  mount();
  fireEvent.click(screen.getByRole('button',{name:'Terminer'}));
  await screen.findByRole('alert');
  fails=false;
  fireEvent.click(screen.getByRole('button',{name:/réessayer/i}));
  await screen.findByRole('link');
  expect(requests()).toHaveLength(2);
});
test('changer de pays exige un choix explicite avant d’oublier une plateforme',async()=>{
  mount(2,1,{...defaultBuddyForm,type:'movie',watchProvider:[71]});
  await screen.findByRole('combobox');
  fireEvent.change(screen.getByRole('combobox'),{target:{value:'US'}});
  await waitFor(()=>expect(get.mock.calls.some(([url,opts])=>url.includes('/watch/')&&opts.params.watch_region==='US')).toBe(true));
  expect((screen.getByRole('button',{name:'Suivant'}) as HTMLButtonElement).disabled).toBe(true);
  await screen.findByRole('button',{name:'FixturePlatform'});
  fireEvent.click(screen.getByRole('button',{name:'Sans préférence de plateforme'}));
  for(let i=0;i<4;i++){fireEvent.click(await screen.findByRole('button',{name:'Suivant'}));}
  fireEvent.click(screen.getByRole('button',{name:'Terminer'}));
  await waitFor(()=>expect(requests()).toHaveLength(1));
  expect(requests()[0][1].params.watch_region).toBe('US');
  expect(requests()[0][1].params.with_watch_providers).toBeUndefined();
});
test('revenir sur la période conserve la date saisie',async()=>{
  mount(5);
  fireEvent.change(screen.getByLabelText('Période'),{target:{value:'custom'}});
  fireEvent.change(screen.getByLabelText('De'),{target:{value:'2010'}});
  expect((screen.getByLabelText('De') as HTMLSelectElement).value).toBe('2010');
  fireEvent.click(screen.getByRole('button',{name:'Suivant'}));
  fireEvent.click(screen.getByRole('button',{name:'Précédent'}));
  expect((screen.getByLabelText('De') as HTMLSelectElement).value).toBe('2010');
});

test.each([['movie','primary_release_date','first_air_date'],['tv','first_air_date','primary_release_date']])(
  'Cette année forme une période inclusive pour %s', async (type, dateKey, otherKey) => {
    const calendar = vi.spyOn(Date.prototype, "getFullYear").mockReturnValue(2027);
    try {
      mount(5,1,{...defaultBuddyForm,type});
      fireEvent.change(screen.getByLabelText('Période'),{target:{value:'current'}});
      const year = "2027";
      expect(screen.queryByLabelText('De')).toBeNull();
      expect(screen.queryByLabelText('À')).toBeNull();
      fireEvent.click(screen.getByRole('button',{name:'Suivant'}));
      fireEvent.click(screen.getByRole('button',{name:'Terminer'}));
      await waitFor(()=>expect(requests()).toHaveLength(1));
      expect(requests()[0][1].params[dateKey+'.gte']).toBe(year+'-01-01');
      expect(requests()[0][1].params[dateKey+'.lte']).toBe(year+'-12-31');
      expect(requests()[0][1].params[otherKey+'.gte']).toBeUndefined();
    } finally {
      calendar.mockRestore();
    }
  }
);
test('toutes les années retire un filtre existant',async()=>{
  mount(5,1,{...defaultBuddyForm,type:'movie',period:{start:'2010-01-01',end:'2010-12-31'}});
  fireEvent.change(screen.getByLabelText('Période'),{target:{value:'all'}});
  fireEvent.click(screen.getByRole('button',{name:'Suivant'}));
  fireEvent.click(screen.getByRole('button',{name:'Terminer'}));
  await screen.findByRole('link');
  expect(requests()[0][1].params['primary_release_date.gte']).toBeUndefined();
  expect(requests()[0][1].params['primary_release_date.lte']).toBeUndefined();
});
test('les plateformes locales sont prioritaires et gardent le pays sélectionné même en anglais',async()=>{
  const base=get.getMockImplementation();
  get.mockImplementation((url,opts)=>url.includes('/watch/')?Promise.resolve({data:{results:[
    {provider_id:99,provider_name:'Other',display_priority:0},
    {provider_id:531,provider_name:'Paramount+',display_priority:1},
    {provider_id:119,provider_name:'Amazon Prime Video',display_priority:10},
    {provider_id:8,provider_name:'Netflix',display_priority:12},
    {provider_id:337,provider_name:'Disney+',display_priority:17},
    {provider_id:1899,provider_name:'HBO Max',display_priority:20},
  ]}}):base(url,opts));
  mount(2,1,{...defaultBuddyForm,type:'movie'},'en');
  await screen.findByRole('button',{name:'Netflix'});
  expect((screen.getByRole('combobox') as HTMLSelectElement).value).toBe('FR');
  expect(get.mock.calls.find(([url])=>url.includes('/watch/'))[1].params).toMatchObject({language:'en-US',watch_region:'FR'});
  const brands = screen.getAllByRole('button').map(button=>button.textContent)
    .filter(label=>['Other','Paramount+','Amazon Prime Video','Netflix','Disney+','HBO Max'].includes(label!));
  expect(brands).toEqual(['Netflix','Disney+','Amazon Prime Video','HBO Max','Paramount+','Other']);
});
test('une réponse tardive de l’ancien pays ne réaffiche pas ses plateformes',async()=>{
  const base=get.getMockImplementation();
  let resolveFrance: (value: unknown) => void = () => {};
  get.mockImplementation((url,opts)=>url.includes('/watch/') && opts.params.watch_region==='FR'
    ? new Promise(resolve=>{resolveFrance=resolve;}) : base(url,opts));
  mount(2);
  fireEvent.change(screen.getByRole('combobox'),{target:{value:'US'}});
  await screen.findByRole('button',{name:'FixturePlatform'});
  await act(async()=>resolveFrance({data:{results:[{provider_id:71,provider_name:'Ancienne plateforme'}]}}));
  expect(screen.queryByRole('button',{name:'Ancienne plateforme'})).toBeNull();
});
test('la page 2 est conservée au retour d’une fiche puis l’édition relance en page 1 avec les critères',async()=>{
  Object.defineProperty(window,'scrollTo',{value:vi.fn(),configurable:true});
  mount(6,1,{...defaultBuddyForm,type:'movie',userLocation:'FR',watchProvider:[8],languages:['fr'],
    genre:[28],period:{start:'2014-01-01',end:'2021-12-31'},runtime:{start:0,end:90}});
  fireEvent.click(screen.getByRole('button',{name:'Terminer'}));
  const pagination=await screen.findByRole('navigation',{name:'Pages de résultats'});
  expect(pagination.textContent).toContain('1 / 2');
  fireEvent.click(screen.getByRole('button',{name:'Suivant'}));
  await screen.findByText('2 / 2');
  expect((screen.getByRole('button',{name:'Suivant'}) as HTMLButtonElement).disabled).toBe(true);
  fireEvent.click(screen.getByRole('link'));
  fireEvent.click(screen.getByRole('button',{name:'Retour aux résultats'}));
  await screen.findByText('2 / 2');
  fireEvent.click(screen.getByRole('button',{name:'Modifier ma recherche'}));
  expect((screen.getByLabelText('Critère à modifier') as HTMLSelectElement).value).toBe('5');
  fireEvent.change(screen.getByLabelText('Critère à modifier'),{target:{value:'2'}});
  await screen.findByRole('combobox',{name:'Sélectionnez votre localisation :'});
  expect(screen.queryByRole('button',{name:'Suivant'})).toBeNull();
  fireEvent.click(screen.getByRole('button',{name:'Appliquer les filtres'}));
  await screen.findByText('1 / 2');
  expect(requests().map(call=>call[1].params.page)).toEqual([1,2,2,1]);
  expect(requests()[3][1].params).toMatchObject({
    watch_region:'FR', with_watch_providers:'8',with_original_language:'fr',with_genres:'28',
    'primary_release_date.gte':'2014-01-01','primary_release_date.lte':'2021-12-31','with_runtime.lte':90,
  });
});

test('annuler une modification ramène à la page précédente sans écraser ses filtres',async()=>{
  mount(6,1,{...defaultBuddyForm,type:'movie',period:{start:'2014-01-01',end:'2021-12-31'}});
  fireEvent.click(screen.getByRole('button',{name:'Terminer'}));
  await screen.findByText('1 / 2');
  fireEvent.click(screen.getByRole('button',{name:'Suivant'}));
  await screen.findByText('2 / 2');
  fireEvent.click(screen.getByRole('button',{name:'Modifier ma recherche'}));
  fireEvent.change(screen.getByLabelText('Période'),{target:{value:'current'}});
  fireEvent.click(screen.getByRole('button',{name:'Annuler'}));
  await screen.findByText('2 / 2');
  expect(requests()[requests().length-1][1].params['primary_release_date.gte']).toBe('2014-01-01');
});

test('la remise à zéro des plateformes ne concurrence pas le bouton suivant au départ',async()=>{
  mount(2);
  const platform=await screen.findByRole('button',{name:'FixturePlatform'});
  expect(screen.queryByRole('button',{name:'Sans préférence de plateforme'})).toBeNull();
  fireEvent.click(platform);
  fireEvent.click(screen.getByRole('button',{name:'Sans préférence de plateforme'}));
  expect(platform.getAttribute('aria-pressed')).toBe('false');
});

test('les langues originales se sélectionnent indépendamment et sont recherchées avec les mêmes filtres', async () => {
  get.mockImplementation((url, opts) => {
    if (url.includes('/discover/')) {
      const language = opts.params.with_original_language;
      return Promise.resolve({data:{results:[{id:language === 'fr' ? 100 : 200, original_language:language}],total_pages:1,total_results:1}});
    }
    return Promise.resolve({data:{genres:[]}});
  });
  mount(3);
  const french = screen.getByRole('button', {name:'Français'});
  const korean = screen.getByRole('button', {name:'Coréen'});
  fireEvent.click(korean);
  fireEvent.click(french);
  expect(french.getAttribute('aria-pressed')).toBe('true');
  expect(korean.getAttribute('aria-pressed')).toBe('true');
  fireEvent.click(korean);
  expect(korean.getAttribute('aria-pressed')).toBe('false');
  expect(french.getAttribute('aria-pressed')).toBe('true');
  fireEvent.click(korean);
  for(let i=0;i<3;i++) fireEvent.click(screen.getByRole('button',{name:'Suivant'}));
  fireEvent.click(screen.getByRole('button',{name:'Terminer'}));
  expect(await screen.findAllByRole('link')).toHaveLength(2);
  expect(requests().map(([,options])=>options.params.with_original_language).sort()).toEqual(['fr','ko']);
  for (const [,options] of requests()) expect(options.params.watch_region).toBe('FR');
});

test('la fourchette de durée valide les deux bornes et les transmet pour une série', async () => {
  mount(7,1,{...defaultBuddyForm,type:'tv'});
  fireEvent.change(screen.getByRole('combobox',{name:'Durée'}),{target:{value:'custom'}});
  fireEvent.change(screen.getByRole('spinbutton',{name:'Minimum (min)'}),{target:{value:'35'}});
  fireEvent.change(screen.getByRole('spinbutton',{name:'Maximum (min)'}),{target:{value:'20'}});
  expect((screen.getByRole('button',{name:'Terminer'}) as HTMLButtonElement).disabled).toBe(true);
  expect(screen.getByRole('alert').textContent).toMatch(/durée minimale/);
  fireEvent.change(screen.getByRole('spinbutton',{name:'Maximum (min)'}),{target:{value:'50'}});
  fireEvent.click(screen.getByRole('button',{name:'Terminer'}));
  await screen.findByRole('link');
  expect(requests()[0][0]).toMatch(/discover\/tv$/);
  expect(requests()[0][1].params).toMatchObject({'with_runtime.gte':35,'with_runtime.lte':50});
});

test('le filtre sans limite ne transmet pas de plafond arbitraire', async () => {
  mount();
  fireEvent.click(screen.getByRole('button',{name:'Terminer'}));
  await screen.findByRole('link');
  expect(requests()[0][1].params['with_runtime.gte']).toBeUndefined();
  expect(requests()[0][1].params['with_runtime.lte']).toBeUndefined();
});

test("la carte Romance est distincte du genre TV et explique sa sélection", async () => {
  get.mockResolvedValue({data:{genres:[{id:18,name:'Drame'}]}});
  mount(4,1,{...defaultBuddyForm,type:'tv'});
  await screen.findByRole('button',{name:'Drame',exact:true});
  const romance = screen.getByRole('button',{name:'Romance',exact:true});
  expect(romance.getAttribute('aria-pressed')).toBe('false');
  fireEvent.click(romance);
  expect(romance.getAttribute('aria-pressed')).toBe('true');
  expect(screen.getByText(/intrigue secondaire/)).not.toBeNull();
});
test("le genre Romance natif reste disponible pour les films", async () => {
  get.mockResolvedValue({data:{genres:[{id:10749,name:'Romance'}]}});
  mount(4,1,{...defaultBuddyForm,type:'movie'});
  expect(await screen.findByRole('button',{name:'Romance',exact:true})).not.toBeNull();
});

const romanceFlow = () => {
  fireEvent.click(screen.getByRole('button',{name:'Romance',exact:true}));
  fireEvent.click(screen.getByRole('button',{name:'Suivant'}));
  fireEvent.click(screen.getByRole('button',{name:'Suivant'}));
  fireEvent.click(screen.getByRole('button',{name:'Terminer'}));
};

test('Romance couvre le catalogue paginé et combine les plateformes par OU', async () => {
  const ordinary = get.getMockImplementation();
  get.mockImplementation((url, opts) => {
    if (!url.endsWith('/discover/tv')) return ordinary(url, opts);
    const start = opts.params.page === 1 ? 300000 : 300020;
    const length = opts.params.page === 1 ? 20 : 2;
    return Promise.resolve({data:{results:Array.from({length}, (_,i)=>({id:start+i,name:'Série fictive '+i})),total_pages:2,total_results:22}});
  });
  mount(4,1,{...defaultBuddyForm,type:'tv',watchProvider:[8,119,337]});
  romanceFlow();
  await screen.findByText('1 / 2');
  expect(screen.getAllByRole('link')).toHaveLength(20);
  expect(requests()[0][1].params).toMatchObject({with_keywords:'9840|215295|389245|9799|304976|157303|182325|248451|269719|282984|323305|368947|240305|319872|353629',with_watch_providers:'8|119|337',watch_region:'FR',page:1});
  expect(requests()[0][1].params.with_original_language).toBeUndefined();
  expect(requests()[0][1].params['first_air_date.gte']).toBeUndefined();
  expect(requests()[0][1].params['with_runtime.gte']).toBeUndefined();
  fireEvent.click(screen.getByRole('button',{name:'Suivant'}));
  await screen.findByText('2 / 2');
  expect(screen.getAllByRole('link').map(a=>a.getAttribute('href'))).toEqual(['/tvDetails/300020','/tvDetails/300021']);
  expect(get.mock.calls.some(([url]) => url.endsWith('/search/keyword'))).toBe(false);
  expect(requests().map(([,options])=>options.params.page)).toEqual([1,2]);
});

test('la recherche Romance conserve langue, pays, genre, période et durée', async () => {
  mount(4,1,{...defaultBuddyForm,type:'tv',userLocation:'FR',languages:['ko'],genre:[18],
    watchProvider:[337],period:{start:'2022-01-01',end:'2022-12-31'},runtime:{start:27,end:42}});
  romanceFlow();
  await screen.findByRole('link');
  expect(requests()[0][1].params).toMatchObject({with_keywords:expect.stringMatching(/^9840\|/),with_watch_providers:'337',
    with_genres:'18',watch_region:'FR',with_original_language:'ko','first_air_date.gte':'2022-01-01',
    'first_air_date.lte':'2022-12-31','with_runtime.gte':27,'with_runtime.lte':42});
});

test("une réponse catalogue vide ne supprime pas le filtre en silence", async () => {
  const ordinary = get.getMockImplementation();
  get.mockImplementation((url, opts) => url.endsWith('/discover/tv')
    ? Promise.resolve({data:{results:[],total_pages:0,total_results:0}}) : ordinary(url, opts));
  mount(4,1,{...defaultBuddyForm,type:'tv',watchProvider:[337]});
  romanceFlow();
  await waitFor(()=>expect(requests()).toHaveLength(1));
  expect(requests()[0][1].params.with_keywords).toBeTruthy();
  expect(screen.queryAllByRole('link')).toHaveLength(0);
});
