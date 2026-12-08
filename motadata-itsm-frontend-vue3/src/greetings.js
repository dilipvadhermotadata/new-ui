const greetUser = () => {
  let Figlet
  let AnsiShadow
  import('figlet')
    .then((d) => {
      Figlet = d.default || d
      return import('figlet/importable-fonts/Block.js')
    })
    .then((d) => {
      AnsiShadow = d.default || d
      Figlet.parseFont('Ansi Shadow', AnsiShadow)

      Figlet(
        'MOTADATA',
        {
          font: 'Ansi Shadow',
        },
        function (err, data) {
          if (err) {
            // Greeting generation failed
          } else {
            // Greeting generated successfully
          }
        }
      )
    })
}

greetUser()
