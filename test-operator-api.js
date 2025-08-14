// Script de test pour l'API opérateur types RDV
const baseUrl = 'http://localhost:5000/api';

async function testOperatorTypesApi() {
  try {
    console.log('🔐 Test de connexion opérateur...');
    
    // 1. Connexion opérateur
    const loginResponse = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        email: 'operateur.test@example.com',
        motDePasse: 'password123'
      })
    });

    const loginData = await loginResponse.json();
    console.log('Réponse de connexion:', JSON.stringify(loginData, null, 2));
    
    if (!loginData.success) {
      console.error('❌ Échec de la connexion:', loginData.message);
      return;
    }

    console.log('✅ Connexion réussie pour:', loginData.data?.user?.nom || loginData.data?.user?.email);
    const token = loginData.data?.token;

    // 2. Test GET types RDV
    console.log('\n📋 Test récupération des types RDV...');
    const getResponse = await fetch(`${baseUrl}/operateur/types-rdv`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });

    if (getResponse.ok) {
      const getData = await getResponse.json();
      console.log('✅ Types RDV récupérés:', getData.data?.length || 0, 'éléments');
    } else {
      const errorText = await getResponse.text();
      console.error('❌ Erreur GET:', getResponse.status, errorText);
    }

    // 3. Test POST nouveau type
    console.log('\n➕ Test création d\'un nouveau type...');
    const postResponse = await fetch(`${baseUrl}/operateur/types-rdv`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        nom: 'Test Suppression ' + Date.now(),
        duree: 45,
        description: 'Type créé pour test de suppression'
      })
    });

    let typeIdToDelete = null;
    if (postResponse.ok) {
      const postData = await postResponse.json();
      console.log('✅ Type créé:', postData.data?.nom);
      typeIdToDelete = postData.data?._id;
    } else {
      const errorText = await postResponse.text();
      console.error('❌ Erreur POST:', postResponse.status, errorText);
    }

    // 4. Test DELETE type
    if (typeIdToDelete) {
      console.log('\n🗑️ Test suppression du type...');
      const deleteResponse = await fetch(`${baseUrl}/operateur/types-rdv/${typeIdToDelete}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (deleteResponse.ok) {
        const deleteData = await deleteResponse.json();
        console.log('✅ Type supprimé:', deleteData.message);
      } else {
        const errorText = await deleteResponse.text();
        console.error('❌ Erreur DELETE:', deleteResponse.status, errorText);
      }
    }

  } catch (error) {
    console.error('❌ Erreur générale:', error.message);
  }
}

// Exécution du test
testOperatorTypesApi();
