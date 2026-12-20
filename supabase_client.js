/* Tormenta 20 - cliente mínimo Supabase para ficha ativa online
   Ajuste só URL e anonKey. Mantive o nome anonKey para combinar com seu código.
*/
(function (global) {
  const SUPA = {
    client: null,
    config: {
      url: 'https://vjfpaondnebqbypcjfrw.supabase.co',
      anonKey: 'sb_publishable_UJ1kbOfPaaWOx-R84GFwwQ_zh9Q9Ew5'
    },
    state: {
      user: null,
      currentMesaId: null,

      channel: null,
      isSaving: false,
      lastSyncedAt: null,
      onRemoteCharacterChange: null,
      onAuthChange: null
    }
  };

  // Uma fila por registro. Edições distintas não cancelam umas às outras.
  const filas=new Map();
  // Só há retentativa nesta aba e com o mesmo perfil. Nunca reenvia ao trocar de conta.
  function avisar(){
    if(!window.document)return;
    const aviso=document.getElementById('t20-pendencias');
    if(!aviso)return;
    const n=[...filas.values()].filter(x=>x.falhou).length;
    aviso.hidden=!n;
    aviso.querySelector('span').textContent=n?
      (n===1?'1 alteração não salva.':n+' registros não salvos.')+' Mantenha esta aba aberta.':'';
  }
  function repetirPendentes(){
    for(const item of filas.values()){
      if(item.falhou&&!item.timer&&item.usuario===SUPA.state.user?.id){
        item.falhou=false;
        item.repetir().catch(()=>{});
      }
    }
    avisar();
  }
  window.addEventListener?.('beforeunload',event=>{
    if(filas.size){event.preventDefault();event.returnValue=true}
  });
  function fila(id,mesaId,gravar,espera){
    const usuario=SUPA.state.user?.id;
    if(!usuario)return;
    const item=filas.get(id)||{fim:Promise.resolve(),usuario};
    clearTimeout(item.timer);
    item.mesaId=mesaId;
    filas.set(id,item);
    const executar=()=>{
      item.timer=null;
      const fim=item.fim.catch(()=>{}).then(()=>{
        if(filas.get(id)===item&&usuario===SUPA.state.user?.id)return gravar();
      });
      item.fim=fim;
      return fim.catch(erro=>{
        if(filas.get(id)===item&&item.fim===fim&&!item.timer&&usuario===SUPA.state.user?.id){
          item.falhou=true;
          avisar();
        }
        throw erro;
      }).finally(()=>{
        if(filas.get(id)===item&&item.fim===fim&&!item.timer&&!item.falhou){
          filas.delete(id);
          avisar();
        }
      });
    };
    item.repetir=executar;
    item.falhou=false;
    if(espera===undefined)return executar();
    item.timer=setTimeout(()=>executar().catch(()=>{}),espera);
  }
  async function cancelar(id){
    const item=filas.get(id);
    if(!item)return;
    clearTimeout(item.timer);
    filas.delete(id);
    avisar();
    await item.fim.catch(()=>{});
  }
  async function cancelarMesa(mesaId,soAmeacas=false){
    await Promise.all([...filas].filter(([id,x])=>x.mesaId===mesaId&&(!soAmeacas||id.startsWith("a:"))).map(([id])=>cancelar(id)));
  }
  function gravandoAmeaca(id){return filas.has('a:'+id)}
  function ensureClient() {
    if (!window.supabase) throw new Error('Biblioteca do Supabase não carregada.');
    if (!SUPA.client) {
      SUPA.client = window.supabase.createClient(SUPA.config.url, SUPA.config.anonKey);
    }
    return SUPA.client;
  }

  async function init() {
    const client = ensureClient();
    const { data } = await client.auth.getUser();
    SUPA.state.user = data?.user || null;

    client.auth.onAuthStateChange((_event, session) => {
      if(SUPA.state.user?.id!==session?.user?.id){
        for(const id of filas.keys())cancelar(id);
        encerrarMesa();
      }
      SUPA.state.user = session?.user || null;
      if (typeof SUPA.state.onAuthChange === 'function') {
        SUPA.state.onAuthChange(SUPA.state.user);
      }
    });

    return SUPA.state.user;
  }

  function onAuthChange(callback) {
    SUPA.state.onAuthChange = typeof callback === 'function' ? callback : null;
  }

  async function signUp(email, password, displayName) {
    const client = ensureClient();
    const { data, error } = await client.auth.signUp({
      email,
      password,
      options: {
        data: { display_name: displayName || email.split('@')[0] }
      }
    });
    if (error) throw error;
    SUPA.state.user = data?.user || null;
    return data;
  }
    async function alterarSenha(novaSenha) {
        const client = ensureClient();

        if (!SUPA.state.user) {
            throw new Error("Usuário não autenticado.");
        }

        const senha = String(novaSenha || "");
        if (!senha) {
            throw new Error("Informe a nova senha.");
        }

        const { data, error } = await client.auth.updateUser({
            password: senha
        });

        if (error) throw error;
        return data;
    }

    async function alterarNomeUsuario(nomeExibicao) {
        const client = ensureClient();

        if (!SUPA.state.user) {
            throw new Error("Usuario nao autenticado.");
        }

        const nome = String(nomeExibicao || "").trim();
        if (!nome) {
            throw new Error("Informe o nome de usuario.");
        }

        const { data, error } = await client.auth.updateUser({
            data: { display_name: nome }
        });

        if (error) throw error;
        SUPA.state.user = data?.user || SUPA.state.user;
        return data;
    }
  async function signIn(email, password) {
    const client = ensureClient();
    const { data, error } = await client.auth.signInWithPassword({ email, password });
    if (error) throw error;
    SUPA.state.user = data?.user || null;
    return data;
  }

  async function signOut() {
    const client = ensureClient();
    if (SUPA.state.channel) {
      await client.removeChannel(SUPA.state.channel);
      SUPA.state.channel = null;
    }
    const { error } = await client.auth.signOut();
    if (error) throw error;
    SUPA.state.user = null;
  }

  async function listarMesas() {
    const client = ensureClient();
    const { data, error } = await client
      .from('mesas')
      .select('id, nome, codigo_convite, master_user_id, created_at')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data || [];
  }

  async function criarMesa(nome) {
  const client = ensureClient();
  const nomeLimpo = String(nome || "").trim();
  if (!nomeLimpo) throw new Error("Informe o nome da mesa.");

  const { data, error } = await client.rpc("criar_mesa", { _nome: nomeLimpo });

  if (error) {
    if (
      error.code === "23505" ||
      String(error.message || "").toLowerCase().includes("duplicate") ||
      String(error.message || "").toLowerCase().includes("unique")
    ) {
      throw new Error("Já existe uma mesa com esse nome. Escolha outro.");
    }
    throw error;
  }

  SUPA.state.currentMesaId = data;
  return data;
}
    async function listarMinhasMesas() {
        const client = ensureClient();
        if (!SUPA.state.user) throw new Error("Usuário não autenticado.");

        const { data, error } = await client
            .from("mesas")
            .select("id, nome, codigo_convite, master_user_id, created_at")
            .eq("master_user_id", SUPA.state.user.id)
            .order("created_at", { ascending: false });

        if (error) throw error;
        return data || [];
    }

    async function buscarMesaPorNome(nome) {
        const client = ensureClient();
        const { data, error } = await client.rpc("buscar_mesa_por_nome", { _nome: nome });

        if (error) throw error;
        return Array.isArray(data) ? (data[0] || null) : data || null;
    }

    async function excluirMesa(mesaId) {
        await cancelarMesa(mesaId);
        const client = ensureClient();
        const { error } = await client.rpc("excluir_mesa", { _mesa_id: mesaId });
        if (error) throw error;
        return true;
    }

  async function entrarNaMesaPorCodigo(codigo) {
    const client = ensureClient();
    const { data, error } = await client.rpc('entrar_na_mesa_por_codigo', { _codigo: codigo });
    if (error) throw error;
    SUPA.state.currentMesaId = data;
    return data;
  }

  async function listarMinhasFichas() {
    const client = ensureClient();
    if (!SUPA.state.user) throw new Error('Usuário não autenticado.');

    const { data, error } = await client
      .from('characters')
      .select('id, mesa_id, nome, ficha_local_id, ficha_json, is_active, updated_at')
      .eq('owner_user_id', SUPA.state.user.id)
      .order('updated_at', { ascending: false });
    if (error) throw error;
    return data || [];
  }

  async function buscarMesaPorId(mesaId) {
    const client = ensureClient();
    const { data, error } = await client
      .from('mesas')
      .select('id, nome, codigo_convite, master_user_id, created_at')
      .eq('id', mesaId)
      .maybeSingle();
    if (error) throw error;
    return data;
  }

  async function excluirFichaPorLocalId(fichaLocalId) {
        await cancelar('f:'+fichaLocalId);
    const client = ensureClient();
    if (!SUPA.state.user) throw new Error('Usuário não autenticado.');

    const { error } = await client
      .from('characters')
      .delete()
      .eq('owner_user_id', SUPA.state.user.id)
      .eq('ficha_local_id', String(fichaLocalId));

    if (error) throw error;
    return true;
  }

  async function listarFichasAtivasDaMesa(mesaId) {
    const client = ensureClient();
    const { data, error } = await client
      .from('characters')
      .select('id, owner_user_id, mesa_id, nome, ficha_local_id, ficha_json, is_active, updated_at')
      .eq('mesa_id', mesaId)
      .eq('is_active', true)
      .order('updated_at', { ascending: false });
    if (error) throw error;
    return data || [];
  }

  async function ativarFicha({ mesaId, ficha }) {
    const client = ensureClient();
    if (!SUPA.state.user) throw new Error('Usuário não autenticado.');

    const { error: errorDeactivate } = await client
      .from('characters')
      .update({ is_active: false })
      .eq('owner_user_id', SUPA.state.user.id)
      .eq('mesa_id', mesaId);
    if (errorDeactivate) throw errorDeactivate;

    const payload = {
      owner_user_id: SUPA.state.user.id,
      mesa_id: mesaId,
      nome: ficha.nome || 'Sem nome',
      ficha_local_id: String(ficha.id),
      ficha_json: ficha,
      is_active: true
    };

    const { data, error } = await client
      .from('characters')
      .upsert(payload, { onConflict: 'owner_user_id,ficha_local_id' })
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  async function desativarFicha({ mesaId, fichaLocalId }) {
    const client = ensureClient();
    if (!SUPA.state.user) throw new Error('Usuário não autenticado.');

    const { error } = await client
      .from('characters')
      .update({ is_active: false })
      .eq('owner_user_id', SUPA.state.user.id)
      .eq('mesa_id', mesaId)
      .eq('ficha_local_id', String(fichaLocalId));

    if (error) throw error;
    return true;
  }
    async function salvarAmeacaMestre({ mesaId, ameaca }) {
        const client = ensureClient();
        if (!SUPA.state.user) throw new Error("Usuário não autenticado.");

        const payloadFicha = {
            ...ameaca,
            tipoRegistro: "ameaca_mestre",
            origem: "mestre"
        };

        const payload = {
            owner_user_id: SUPA.state.user.id,
            mesa_id: mesaId,
            nome: ameaca.nome || "Ameaça",
            ficha_local_id: `ameaca:${String(ameaca.instanciaId)}`,
            ficha_json: payloadFicha,
            is_active: true
        };

        const { data, error } = await client
            .from("characters")
            .upsert(payload, { onConflict: "owner_user_id,ficha_local_id" })
            .select()
            .single();

        if (error) throw error;
        return data;
    }
    function agendarSyncAmeacaMestre({ mesaId, ameaca, wait = 700 }) {
        fila('a:'+ameaca.instanciaId,mesaId,()=>syncAmeacaMestreAgora({mesaId,ameaca}),wait);
    }

    async function syncAmeacaMestreAgora({ mesaId, ameaca }) {
        const client = ensureClient();
        if (!SUPA.state.user) throw new Error("Usuário não autenticado.");

        SUPA.state.isSaving = true;
        try {
            const payloadFicha = {
                ...ameaca,
                tipoRegistro: "ameaca_mestre",
                origem: "mestre"
            };

            const payload = {
                owner_user_id: SUPA.state.user.id,
                mesa_id: mesaId,
                nome: ameaca.nome || "Ameaça",
                ficha_local_id: `ameaca:${String(ameaca.instanciaId)}`,
                ficha_json: payloadFicha,
                is_active: true
            };

            const { data, error } = await client
                .from("characters")
                .upsert(payload, { onConflict: "owner_user_id,ficha_local_id" })
                .select()
                .single();

            if (error) throw error;

            SUPA.state.lastSyncedAt = new Date().toISOString();
            return data;
        } finally {
            SUPA.state.isSaving = false;
        }
    }

    async function removerAmeacaMestre({ mesaId, instanciaId }) {
        await cancelar('a:'+instanciaId);
        const client = ensureClient();
        if (!SUPA.state.user) throw new Error("Usuário não autenticado.");

        const { error } = await client
            .from("characters")
            .delete()
            .eq("mesa_id", mesaId)
            .eq("owner_user_id", SUPA.state.user.id)
            .eq("ficha_local_id", `ameaca:${String(instanciaId)}`);

        if (error) throw error;
        return true;
    }

    async function removerTodasAmeacasMestreDaMesa(mesaId) {
        await cancelarMesa(mesaId,true);
        const client = ensureClient();
        if (!SUPA.state.user) throw new Error("Usuário não autenticado.");

        const { error } = await client
            .from("characters")
            .delete()
            .eq("mesa_id", mesaId)
            .eq("owner_user_id", SUPA.state.user.id)
            .like("ficha_local_id", "ameaca:%");

        if (error) throw error;
        return true;
    }
  async function syncFichaAtivaAgora({ mesaId, ficha }) {
    const client = ensureClient();
    if (!SUPA.state.user) throw new Error('Usuário não autenticado.');

    SUPA.state.isSaving = true;
    try {
      const payload = {
        owner_user_id: SUPA.state.user.id,
        mesa_id: mesaId,
        nome: ficha.nome || 'Sem nome',
        ficha_local_id: String(ficha.id),
        ficha_json: ficha,
        is_active: true
      };

      const { data, error } = await client
        .from('characters')
        .upsert(payload, { onConflict: 'owner_user_id,ficha_local_id' })
        .select()
        .single();

      if (error) throw error;

      SUPA.state.lastSyncedAt = new Date().toISOString();
      return data;
    } finally {
      SUPA.state.isSaving = false;
    }
  }

  function agendarSyncFichaAtiva({ mesaId, ficha, wait = 900 }) {
    fila('f:'+ficha.id,mesaId,()=>syncFichaAtivaAgora({mesaId,ficha}),wait);
  }
  async function flushSyncFichaAtiva({ mesaId, ficha }) {
    return fila('f:'+ficha.id,mesaId,()=>syncFichaAtivaAgora({mesaId,ficha}));
  }

  async function uploadImagemPersonagem({ fichaId, tipo, blob, contentType }) {
    const client = ensureClient();
    if (!SUPA.state.user) throw new Error('Usuário não autenticado.');

    const tipoArquivo = tipo === 'avatar' ? 'avatar' : 'banner';
    const extensao = String(contentType || '').toLowerCase().includes('png') ? 'png' : 'jpg';
    const caminho = `${SUPA.state.user.id}/${String(fichaId)}/${tipoArquivo}.${extensao}`;

    const { error } = await client.storage
      .from('character-images')
      .upload(caminho, blob, {
        contentType: contentType || 'image/jpeg',
        upsert: true
      });

    if (error) throw error;

    const { data } = client.storage
      .from('character-images')
      .getPublicUrl(caminho);

    return {
      path: caminho,
      url: data?.publicUrl ? `${data.publicUrl}?v=${Date.now()}` : ''
    };
  }

  async function excluirImagensPersonagem(paths) {
    const client = ensureClient();
    if (!SUPA.state.user) throw new Error('Usuário não autenticado.');

    const lista = (Array.isArray(paths) ? paths : [])
      .map(path => String(path || '').trim())
      .filter(Boolean)
      .filter(path => path.startsWith(`${SUPA.state.user.id}/`));

    if (!lista.length) return true;

    const { error } = await client.storage
      .from('character-images')
      .remove(lista);

    if (error) throw error;
    return true;
  }

  let assinatura=0;
  async function encerrarMesa(){
    ++assinatura;
    const anterior=SUPA.state.channel;
    SUPA.state.channel=null;
    SUPA.state.onRemoteCharacterChange=null;
    if(anterior)await ensureClient().removeChannel(anterior);
  }
  async function assinarMesaAtiva(mesaId,onChange){
    const client=ensureClient();
    const encerramento=encerrarMesa();
    const chave=assinatura;
    await encerramento;
    if(chave!==assinatura)return;
    SUPA.state.onRemoteCharacterChange = onChange || null;
    SUPA.state.currentMesaId = mesaId;

    const channel = client
      .channel(`mesa-${mesaId}-characters`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'characters',
          filter: `mesa_id=eq.${mesaId}`
        },
        () => {if(chave===assinatura)onChange?.()}
      )
      .subscribe(status=>{
        if(chave===assinatura&&status==='SUBSCRIBED')onChange?.();
      });

    SUPA.state.channel = channel;
    return channel;
  }

  global.T20Supabase = {
    SUPA,
    init,
    onAuthChange,
    signUp,
    signIn,
    signOut,
    listarMesas,
    criarMesa,
    entrarNaMesaPorCodigo,
    listarFichasAtivasDaMesa,
    listarMinhasFichas,
    buscarMesaPorId,
    excluirFichaPorLocalId,
    ativarFicha,
    desativarFicha,
    syncFichaAtivaAgora,
    agendarSyncFichaAtiva,
    flushSyncFichaAtiva,
    repetirPendentes,assinarMesaAtiva,encerrarMesa,gravandoAmeaca,
    listarMinhasMesas,
    buscarMesaPorNome,
    excluirMesa,
    alterarSenha,
    alterarNomeUsuario,
    uploadImagemPersonagem,
    excluirImagensPersonagem,
    salvarAmeacaMestre,
    removerAmeacaMestre,
    removerTodasAmeacasMestreDaMesa,
    syncAmeacaMestreAgora,
    agendarSyncAmeacaMestre,
    ready: null,
  };

  global.T20Supabase.ready = init().catch((err) => {
    console.error('Erro ao inicializar Supabase:', err);
    return null;
  });
})(window);
