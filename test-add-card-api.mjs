import fetch from 'node-fetch'

const API_BASE = 'http://localhost:5000'

async function testAddCard() {
  try {
    console.log('Testing Add Card API...\n')

    // Test data
    const testCard = {
      owner: 'test_user',
      Sport: 'Baseball',
      Year: '2023',
      Card: 'Topps Chrome',
      Name: 'Test Player',
      Number: '42',
      Type: 'Base',
      RookieCard: 0,
      SerielNumbered: 0,
      Qty: 1,
      UngradedPrice: 25.50,
      Cost: 15.00,
      SerialNumber: 0,
      ProductType: 'Hobby Box',
      PurchaseName: 'eBay',
      ImageUrl: '',
      GradingCompany: '',
      Grade: '',
      sportscardspro_id: 'test-id-12345',
      pricecharting_id: ''
    }

    console.log('Sending request with data:')
    console.log(JSON.stringify(testCard, null, 2))

    const response = await fetch(`${API_BASE}/api/mycards/add`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(testCard)
    })

    const result = await response.json()
    console.log('\nResponse status:', response.status)
    console.log('Response:', JSON.stringify(result, null, 2))

    if (response.ok) {
      console.log('\n✓ Card added successfully with ID:', result.id)
    } else {
      console.log('\n✗ Error:', result.error)
    }

  } catch (err) {
    console.error('Test error:', err.message)
  }
}

testAddCard()
