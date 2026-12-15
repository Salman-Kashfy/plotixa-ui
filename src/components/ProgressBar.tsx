import {Box, LinearProgress} from "@mui/material";

const ProgressBar = ({formLoader}: {formLoader: boolean}) =>{
    return (
        <Box sx={{height: '4px'}}>
            { formLoader ? <LinearProgress/> : <></> }
        </Box>
    )
}

export default ProgressBar